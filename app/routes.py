"""Core web routes for SkillLoop (Landing, Dashboard, Profile, Matches, Evaluation, Marketplace, Requests, Sessions, Quizzes, Progress, Network)."""

from functools import wraps

from flask import (
    Blueprint,
    abort,
    current_app,
    flash,
    redirect,
    render_template,
    request,
    url_for,
)
from flask_login import current_user, login_required
from sqlalchemy import or_

from app import db
from app.auth import is_allowed_domain
from app.forms import AddSkillForm, ProfileForm
from app.models import ExchangeRequest, Report, User, UserSkill
from app.quizzes import (
    PASSING_SCORE,
    QUIZ_BANK,
    apply_quiz_verification,
    compute_user_progress,
    grade_quiz,
)
from config import Config
from ml.evaluate import run_evaluation_and_ablation
from ml.matcher import find_matches, user_to_profile
from ml.network import build_skill_network, detect_three_way_cycles
from ml.normalizer import normalize_skill

main_bp = Blueprint("main", __name__)


def domain_required(view_func):
    """Require login AND confirm the user's email belongs to ALLOWED_EMAIL_DOMAIN."""

    @wraps(view_func)
    @login_required
    def wrapped(*args, **kwargs):
        if not is_allowed_domain(current_user.email):
            allowed = current_app.config.get("ALLOWED_EMAIL_DOMAIN", "gmail.com")
            flash(
                f"Profile access is restricted to @{allowed} accounts.",
                "danger",
            )
            abort(403)
        return view_func(*args, **kwargs)

    return wrapped


def _can_view_contact_email(viewer: User, target: User) -> bool:
    """Reveal contact email only to the profile owner or after an accepted exchange."""
    if viewer.id == target.id:
        return True
    accepted = ExchangeRequest.query.filter(
        ExchangeRequest.status.in_(["accepted", "completed"]),
        or_(
            (ExchangeRequest.sender_id == viewer.id)
            & (ExchangeRequest.receiver_id == target.id),
            (ExchangeRequest.sender_id == target.id)
            & (ExchangeRequest.receiver_id == viewer.id),
        ),
    ).first()
    return accepted is not None


@main_bp.route("/")
def landing():
    """Render the public SkillLoop landing page with live platform stats."""
    total_students = User.query.filter_by(is_admin=False).count()
    total_skills = UserSkill.query.count()
    total_exchanges = ExchangeRequest.query.filter(
        ExchangeRequest.status.in_(["accepted", "completed"])
    ).count()
    return render_template(
        "landing.html",
        total_students=total_students,
        total_skills=total_skills,
        total_exchanges=total_exchanges,
    )


@main_bp.route("/dashboard")
@domain_required
def dashboard():
    """Render the student's home workspace with readiness, contribution score, and peer preview."""
    offered = current_user.offered_skills
    wanted = current_user.wanted_skills
    availability = current_user.get_availability()
    progress = compute_user_progress(current_user)

    incoming_count = ExchangeRequest.query.filter_by(
        receiver_id=current_user.id, status="pending"
    ).count()
    active_sessions = ExchangeRequest.query.filter(
        ExchangeRequest.status == "accepted",
        or_(
            ExchangeRequest.sender_id == current_user.id,
            ExchangeRequest.receiver_id == current_user.id,
        ),
    ).count()

    readiness_steps = [
        {"label": "Add at least one skill you can teach", "done": len(offered) > 0},
        {"label": "Add at least one skill you want to learn", "done": len(wanted) > 0},
        {"label": "Set your weekly availability slots", "done": len(availability) > 0},
        {"label": "Write a short bio", "done": bool(current_user.bio.strip())},
    ]
    completed_steps = sum(1 for step in readiness_steps if step["done"])
    readiness_pct = int((completed_steps / len(readiness_steps)) * 100)

    peer_previews = (
        User.query.filter(User.id != current_user.id, User.is_admin.is_(False))
        .order_by(User.id.asc())
        .limit(6)
        .all()
    )

    return render_template(
        "dashboard.html",
        offered=offered,
        wanted=wanted,
        availability=availability,
        incoming_count=incoming_count,
        active_sessions=active_sessions,
        completed_sessions=progress["completed_sessions"],
        contribution_score=progress["contribution_score"],
        earned_badges=progress["earned_count"],
        readiness_steps=readiness_steps,
        readiness_pct=readiness_pct,
        peer_previews=peer_previews,
    )


@main_bp.route("/profile", methods=["GET", "POST"])
@domain_required
def profile():
    """Edit profile details, availability slots, and skills to teach or learn."""
    profile_form = ProfileForm(obj=current_user)
    skill_form = AddSkillForm()

    if profile_form.department.data is None:
        profile_form.department.data = current_user.department
    if profile_form.semester.data is None:
        profile_form.semester.data = str(current_user.semester)
    if profile_form.availability.data is None:
        profile_form.availability.data = current_user.get_availability()

    if profile_form.validate_on_submit():
        dept = profile_form.department.data
        sem = int(profile_form.semester.data)
        if dept not in Config.DEPARTMENTS or sem < 1 or sem > 8:
            flash("Invalid department or semester selection.", "danger")
            return redirect(url_for("main.profile"))

        selected_slots = [
            slot
            for slot in (profile_form.availability.data or [])
            if slot in Config.AVAILABILITY_SLOTS
        ]

        current_user.full_name = profile_form.full_name.data.strip()
        current_user.department = dept
        current_user.semester = sem
        current_user.bio = (profile_form.bio.data or "").strip()
        current_user.set_availability(selected_slots)
        db.session.commit()

        flash("Profile and availability updated.", "success")
        return redirect(url_for("main.profile"))

    return render_template(
        "profile.html",
        profile_form=profile_form,
        skill_form=skill_form,
        offered_skills=current_user.offered_skills,
        wanted_skills=current_user.wanted_skills,
    )


@main_bp.route("/profile/skills/add", methods=["POST"])
@domain_required
def add_skill():
    """Add a new offered or wanted skill using the ML normalizer for canonical naming."""
    form = AddSkillForm()
    if form.validate_on_submit():
        raw_name = " ".join(form.skill_name.data.strip().split())
        cleaned_name = normalize_skill(raw_name) or raw_name.lower()
        skill_type = form.skill_type.data
        proficiency = form.proficiency.data if skill_type == "offer" else "Beginner"

        if skill_type not in ("offer", "want"):
            flash("Invalid skill role.", "danger")
            return redirect(url_for("main.profile"))

        if proficiency not in Config.PROFICIENCY_LEVELS:
            proficiency = "Beginner"

        duplicate = UserSkill.query.filter_by(
            user_id=current_user.id,
            normalized_name=cleaned_name,
            skill_type=skill_type,
        ).first()
        if duplicate:
            flash(
                f'"{raw_name}" is already listed under your {skill_type} skills.',
                "warning",
            )
            return redirect(url_for("main.profile"))

        new_skill = UserSkill(
            user_id=current_user.id,
            skill_name=raw_name,
            normalized_name=cleaned_name,
            skill_type=skill_type,
            proficiency=proficiency,
            is_verified=False,
        )
        db.session.add(new_skill)
        db.session.commit()
        flash(f'Added "{raw_name}" to your profile.', "success")
    else:
        for errors in form.errors.values():
            for error in errors:
                flash(error, "danger")

    return redirect(url_for("main.profile"))


@main_bp.route("/profile/skills/<int:skill_id>/delete", methods=["POST"])
@domain_required
def delete_skill(skill_id: int):
    """Remove a skill owned by the currently logged-in student."""
    skill = db.session.get(UserSkill, skill_id)
    if skill is None or skill.user_id != current_user.id:
        abort(403)

    removed_name = skill.skill_name
    db.session.delete(skill)
    db.session.commit()
    flash(f'Removed "{removed_name}" from your profile.', "info")
    return redirect(url_for("main.profile"))


@main_bp.route("/students/<int:user_id>")
@domain_required
def view_student_profile(user_id: int):
    """Display a peer student's minimal profile with email hidden until acceptance."""
    student = db.session.get(User, user_id)
    if student is None or student.is_admin:
        abort(404)

    show_contact = _can_view_contact_email(current_user, student)
    return render_template(
        "student_detail.html",
        student=student,
        show_contact=show_contact,
    )


@main_bp.route("/matches")
@domain_required
def matches():
    """Run the isolated TF-IDF reciprocal matcher and display ranked peer matches."""
    department_filter = (request.args.get("department") or "").strip()
    verified_only = request.args.get("verified_only") == "1"
    try:
        top_k = int(request.args.get("top_k", Config.TOP_K_MATCHES))
    except ValueError:
        top_k = Config.TOP_K_MATCHES
    top_k = max(1, min(top_k, 30))

    target_profile = user_to_profile(current_user)
    peer_users = User.query.filter(
        User.id != current_user.id, User.is_admin.is_(False)
    ).all()
    candidate_profiles = [user_to_profile(u) for u in peer_users]

    match_results = find_matches(
        target=target_profile,
        candidates=candidate_profiles,
        top_k=top_k,
        verified_only=verified_only,
        department_filter=department_filter,
    )

    return render_template(
        "matches.html",
        match_results=match_results,
        departments=Config.DEPARTMENTS,
        department_filter=department_filter,
        verified_only=verified_only,
        top_k=top_k,
    )


@main_bp.route("/evaluation")
@domain_required
def evaluation_view():
    """Display the offline synthetic ML evaluation & ablation study."""
    eval_data = run_evaluation_and_ablation(k=3, save_chart=True)
    return render_template("evaluation.html", eval_data=eval_data)


@main_bp.route("/marketplace")
@domain_required
def marketplace():
    """Searchable, filterable Skill Marketplace with strict contact privacy."""
    keyword = (request.args.get("q") or "").strip()
    department_filter = (request.args.get("department") or "").strip()
    proficiency_filter = (request.args.get("proficiency") or "").strip()
    verified_only = request.args.get("verified_only") == "1"

    query = (
        UserSkill.query.join(User)
        .filter(
            UserSkill.skill_type == "offer",
            User.is_admin.is_(False),
            User.id != current_user.id,
        )
    )

    if department_filter in Config.DEPARTMENTS:
        query = query.filter(User.department == department_filter)
    if proficiency_filter in Config.PROFICIENCY_LEVELS:
        query = query.filter(UserSkill.proficiency == proficiency_filter)
    if verified_only:
        query = query.filter(UserSkill.is_verified.is_(True))
    if keyword:
        norm_kw = normalize_skill(keyword) or keyword.lower()
        like_raw = f"%{keyword}%"
        like_norm = f"%{norm_kw}%"
        query = query.filter(
            or_(
                UserSkill.skill_name.ilike(like_raw),
                UserSkill.normalized_name.ilike(like_norm),
                User.full_name.ilike(like_raw),
            )
        )

    listings = query.order_by(UserSkill.is_verified.desc(), UserSkill.id.desc()).all()

    return render_template(
        "marketplace.html",
        listings=listings,
        keyword=keyword,
        department_filter=department_filter,
        proficiency_filter=proficiency_filter,
        verified_only=verified_only,
        departments=Config.DEPARTMENTS,
        proficiencies=Config.PROFICIENCY_LEVELS,
        availability_slots=Config.AVAILABILITY_SLOTS,
        my_offers=current_user.offered_skills,
    )


@main_bp.route("/requests")
@domain_required
def requests_page():
    """Manage incoming and outgoing exchange requests (contact email revealed only on accept)."""
    incoming = (
        ExchangeRequest.query.filter_by(receiver_id=current_user.id)
        .order_by(ExchangeRequest.created_at.desc())
        .all()
    )
    outgoing = (
        ExchangeRequest.query.filter_by(sender_id=current_user.id)
        .order_by(ExchangeRequest.created_at.desc())
        .all()
    )
    return render_template(
        "requests.html",
        incoming=incoming,
        outgoing=outgoing,
        availability_slots=Config.AVAILABILITY_SLOTS,
    )


@main_bp.route("/requests/send", methods=["POST"])
@domain_required
def send_request():
    """Send a new skill exchange request to a peer student."""
    try:
        receiver_id = int(request.form.get("receiver_id", ""))
    except ValueError:
        flash("Invalid peer student selected.", "danger")
        return redirect(url_for("main.marketplace"))

    receiver = db.session.get(User, receiver_id)
    if receiver is None or receiver.is_admin or receiver.id == current_user.id:
        flash("Cannot send a request to that user.", "danger")
        return redirect(url_for("main.marketplace"))

    offered_skill = (request.form.get("offered_skill") or "").strip()
    wanted_skill = (request.form.get("wanted_skill") or "").strip()
    proposed_slot = (request.form.get("proposed_slot") or "").strip()
    message = (request.form.get("message") or "").strip()

    if not offered_skill or not wanted_skill:
        flash("Please specify both the skill you offer and the skill you want.", "danger")
        return redirect(url_for("main.marketplace"))

    if proposed_slot not in Config.AVAILABILITY_SLOTS:
        proposed_slot = "Saturday Mornings"

    existing = ExchangeRequest.query.filter_by(
        sender_id=current_user.id,
        receiver_id=receiver.id,
        wanted_skill=wanted_skill,
        status="pending",
    ).first()
    if existing:
        flash("You already have a pending request for that skill with this peer.", "warning")
        return redirect(url_for("main.requests_page"))

    new_req = ExchangeRequest(
        sender_id=current_user.id,
        receiver_id=receiver.id,
        offered_skill=offered_skill[:100],
        wanted_skill=wanted_skill[:100],
        proposed_slot=proposed_slot[:100],
        message=message[:400],
        status="pending",
    )
    db.session.add(new_req)
    db.session.commit()
    flash(f"Exchange request sent to {receiver.full_name}!", "success")
    return redirect(url_for("main.requests_page"))


@main_bp.route("/requests/<int:req_id>/respond", methods=["POST"])
@domain_required
def respond_request(req_id: int):
    """Accept or reject an incoming exchange request (receiver only)."""
    exchange_req = db.session.get(ExchangeRequest, req_id)
    if exchange_req is None:
        abort(404)
    if exchange_req.receiver_id != current_user.id:
        abort(403)
    if exchange_req.status != "pending":
        flash("Only pending requests can be accepted or rejected.", "warning")
        return redirect(url_for("main.requests_page"))

    action = (request.form.get("action") or "").strip().lower()
    if action == "accept":
        slot = (request.form.get("proposed_slot") or "").strip()
        if slot in Config.AVAILABILITY_SLOTS:
            exchange_req.proposed_slot = slot
        exchange_req.status = "accepted"
        db.session.commit()
        flash(
            f"Accepted! Contact email for {exchange_req.sender.full_name} is now visible in Requests and Sessions.",
            "success",
        )
    elif action == "reject":
        exchange_req.status = "rejected"
        db.session.commit()
        flash("Request declined.", "info")
    else:
        flash("Invalid action.", "danger")

    return redirect(url_for("main.requests_page"))


@main_bp.route("/sessions")
@domain_required
def sessions_page():
    """View active (accepted) and completed exchange sessions with ratings & reports."""
    active_sessions = (
        ExchangeRequest.query.filter(
            ExchangeRequest.status == "accepted",
            or_(
                ExchangeRequest.sender_id == current_user.id,
                ExchangeRequest.receiver_id == current_user.id,
            ),
        )
        .order_by(ExchangeRequest.updated_at.desc())
        .all()
    )
    completed_sessions = (
        ExchangeRequest.query.filter(
            ExchangeRequest.status == "completed",
            or_(
                ExchangeRequest.sender_id == current_user.id,
                ExchangeRequest.receiver_id == current_user.id,
            ),
        )
        .order_by(ExchangeRequest.updated_at.desc())
        .all()
    )
    return render_template(
        "sessions.html",
        active_sessions=active_sessions,
        completed_sessions=completed_sessions,
    )


@main_bp.route("/sessions/<int:req_id>/complete", methods=["POST"])
@domain_required
def complete_session(req_id: int):
    """Mark an accepted exchange session as completed."""
    exchange_req = db.session.get(ExchangeRequest, req_id)
    if exchange_req is None:
        abort(404)
    if current_user.id not in (exchange_req.sender_id, exchange_req.receiver_id):
        abort(403)
    if exchange_req.status != "accepted":
        flash("Only accepted sessions can be marked as completed.", "warning")
        return redirect(url_for("main.sessions_page"))

    exchange_req.status = "completed"
    db.session.commit()
    flash("Session marked as completed! You can now leave a 1–5 star rating.", "success")
    return redirect(url_for("main.sessions_page"))


@main_bp.route("/sessions/<int:req_id>/rate", methods=["POST"])
@domain_required
def rate_session(req_id: int):
    """Submit a 1-5 star rating and feedback for a completed session."""
    exchange_req = db.session.get(ExchangeRequest, req_id)
    if exchange_req is None:
        abort(404)
    if current_user.id not in (exchange_req.sender_id, exchange_req.receiver_id):
        abort(403)
    if exchange_req.status != "completed":
        flash("Only completed sessions can be rated.", "warning")
        return redirect(url_for("main.sessions_page"))

    try:
        stars = int(request.form.get("rating", "0"))
    except ValueError:
        stars = 0

    if stars < 1 or stars > 5:
        flash("Please choose a rating between 1 and 5 stars.", "danger")
        return redirect(url_for("main.sessions_page"))

    exchange_req.rating = stars
    exchange_req.feedback = (request.form.get("feedback") or "").strip()[:400]
    db.session.commit()
    flash("Thank you! Your session rating has been saved.", "success")
    return redirect(url_for("main.sessions_page"))


@main_bp.route("/reports/submit", methods=["POST"])
@domain_required
def submit_report():
    """Allow students to report an issue with a peer user or skill listing."""
    try:
        reported_user_id = int(request.form.get("reported_user_id", ""))
    except ValueError:
        reported_user_id = None

    reason = (request.form.get("reason") or "").strip()
    if not reason:
        flash("Please provide a reason for your report.", "danger")
        return redirect(request.referrer or url_for("main.dashboard"))

    report = Report(
        reporter_id=current_user.id,
        reported_user_id=reported_user_id,
        reason=reason[:500],
        status="open",
    )
    db.session.add(report)
    db.session.commit()
    flash("Report submitted for administrator review.", "info")
    return redirect(request.referrer or url_for("main.dashboard"))


@main_bp.route("/quizzes")
@domain_required
def quizzes_index():
    """Show the 5 starter skill verification quizzes."""
    return render_template(
        "quiz.html",
        quizzes=list(QUIZ_BANK.values()),
        active_quiz=None,
        result=None,
        passing_score=PASSING_SCORE,
    )


@main_bp.route("/quizzes/<slug>", methods=["GET", "POST"])
@domain_required
def take_quiz(slug: str):
    """Display and grade one of the 5 starter 5-MCQ skill verification quizzes."""
    quiz = QUIZ_BANK.get(slug)
    if quiz is None:
        abort(404)

    result = None
    verified_names: list[str] = []

    if request.method == "POST":
        result = grade_quiz(slug, request.form)
        if result is not None:
            verified_names = apply_quiz_verification(
                current_user, slug, result["score"]
            )
            db.session.commit()
            if result["passed"]:
                flash(
                    f"Passed with {result['score']}/5! Matching skills are now Verified.",
                    "success",
                )
            else:
                flash(
                    f"Scored {result['score']}/5. Score at least {PASSING_SCORE}/5 to earn the Verified badge.",
                    "warning",
                )

    return render_template(
        "quiz.html",
        quizzes=list(QUIZ_BANK.values()),
        active_quiz=quiz,
        result=result,
        verified_names=verified_names,
        passing_score=PASSING_SCORE,
    )


@main_bp.route("/progress")
@domain_required
def progress_page():
    """Display personal Progress, Earned Milestone Badges, and Contribution Score."""
    progress = compute_user_progress(current_user)
    return render_template(
        "progress.html",
        progress=progress,
        offered_skills=current_user.offered_skills,
    )


@main_bp.route("/network")
@domain_required
def network_page():
    """Display interactive NetworkX/Plotly Skill Network and 3-Way Exchange Cycles."""
    department_filter = (request.args.get("department") or "").strip()
    verified_only = request.args.get("verified_only") == "1"

    all_students = User.query.filter_by(is_admin=False).all()
    profiles = [user_to_profile(u) for u in all_students]

    network_data = build_skill_network(
        profiles=profiles,
        department_filter=department_filter,
        min_score=0.35,
        verified_only=verified_only,
    )
    cycles = detect_three_way_cycles(
        profiles=profiles,
        target_user_id=current_user.id if not current_user.is_admin else None,
        verified_only=verified_only,
        max_cycles=6,
    )
    # Also surface general campus 3-way barter examples if current user isn't in one yet.
    if not cycles:
        cycles = detect_three_way_cycles(
            profiles=profiles,
            target_user_id=None,
            verified_only=verified_only,
            max_cycles=6,
        )

    return render_template(
        "network.html",
        network_data=network_data,
        cycles=cycles,
        departments=Config.DEPARTMENTS,
        department_filter=department_filter,
        verified_only=verified_only,
    )
