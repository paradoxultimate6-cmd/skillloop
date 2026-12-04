"""Admin-only dashboard blueprint for moderation, user management, and Plotly analytics."""

from collections import Counter
from functools import wraps

from flask import Blueprint, abort, flash, redirect, render_template, request, url_for
from flask_login import current_user, login_required
import plotly.graph_objects as go

from app import db
from app.models import ExchangeRequest, Report, User, UserSkill
from config import Config
from ml.normalizer import display_skill_label

admin_bp = Blueprint("admin", __name__, url_prefix="/admin")


def admin_required(view_func):
    """Restrict access strictly to authenticated administrators (403 otherwise)."""

    @wraps(view_func)
    @login_required
    def wrapped(*args, **kwargs):
        if not current_user.is_admin:
            abort(403)
        return view_func(*args, **kwargs)

    return wrapped


def _build_admin_charts() -> dict[str, str]:
    """Generate 3 interactive Plotly charts for the Admin Dashboard."""
    # 1. Most popular offered vs wanted normalized skills (Top 8)
    offer_counts = Counter(
        s.normalized_name for s in UserSkill.query.filter_by(skill_type="offer").all()
    )
    want_counts = Counter(
        s.normalized_name for s in UserSkill.query.filter_by(skill_type="want").all()
    )
    combined = Counter()
    combined.update(offer_counts)
    combined.update(want_counts)
    top_skills = [skill for skill, _ in combined.most_common(8)]

    if top_skills:
        labels = [display_skill_label(s) for s in top_skills]
        skills_fig = go.Figure(
            data=[
                go.Bar(
                    name="Offered",
                    x=labels,
                    y=[offer_counts.get(s, 0) for s in top_skills],
                    marker_color="#3730A3",
                ),
                go.Bar(
                    name="Wanted",
                    x=labels,
                    y=[want_counts.get(s, 0) for s in top_skills],
                    marker_color="#0D9488",
                ),
            ]
        )
        skills_fig.update_layout(
            title="Top Skills: Supply (Offered) vs. Demand (Wanted)",
            barmode="group",
            template="plotly_white",
            height=340,
            margin=dict(l=35, r=20, t=55, b=70),
        )
        skills_chart = skills_fig.to_html(full_html=False, include_plotlyjs="cdn")
    else:
        skills_chart = "<p>No skill data available yet.</p>"

    # 2. Exchange Request Status Breakdown
    statuses = ["pending", "accepted", "completed", "rejected"]
    status_counts = [
        ExchangeRequest.query.filter_by(status=st).count() for st in statuses
    ]
    status_fig = go.Figure(
        data=[
            go.Bar(
                x=[s.title() for s in statuses],
                y=status_counts,
                marker_color=["#D97706", "#3730A3", "#0D9488", "#94A3B8"],
            )
        ]
    )
    status_fig.update_layout(
        title="Exchange Request Status Distribution",
        template="plotly_white",
        height=340,
        margin=dict(l=35, r=20, t=55, b=50),
    )
    requests_chart = status_fig.to_html(full_html=False, include_plotlyjs="cdn")

    # 3. Department Activity (Students & Skills per Department)
    depts = Config.DEPARTMENTS
    student_counts = [
        User.query.filter_by(department=d, is_admin=False).count() for d in depts
    ]
    skill_counts = [
        UserSkill.query.join(User).filter(User.department == d, User.is_admin.is_(False)).count()
        for d in depts
    ]
    dept_fig = go.Figure(
        data=[
            go.Bar(name="Students", x=depts, y=student_counts, marker_color="#0D9488"),
            go.Bar(name="Skill Listings", x=depts, y=skill_counts, marker_color="#3730A3"),
        ]
    )
    dept_fig.update_layout(
        title="Department Activity (Students & Skill Listings)",
        barmode="group",
        template="plotly_white",
        height=340,
        margin=dict(l=35, r=20, t=55, b=50),
    )
    dept_chart = dept_fig.to_html(full_html=False, include_plotlyjs="cdn")

    return {
        "skills_chart": skills_chart,
        "requests_chart": requests_chart,
        "dept_chart": dept_chart,
    }


@admin_bp.route("/")
@admin_required
def dashboard():
    """Render the Admin Moderation & Analytics Console."""
    users = User.query.order_by(User.id.asc()).all()
    skills = (
        UserSkill.query.join(User)
        .order_by(UserSkill.created_at.desc())
        .limit(40)
        .all()
    )
    reports = Report.query.order_by(Report.created_at.desc()).all()

    stats = {
        "students": User.query.filter_by(is_admin=False).count(),
        "skills": UserSkill.query.count(),
        "verified_skills": UserSkill.query.filter_by(is_verified=True).count(),
        "open_reports": Report.query.filter_by(status="open").count(),
    }
    charts = _build_admin_charts()

    return render_template(
        "admin.html",
        users=users,
        skills=skills,
        reports=reports,
        stats=stats,
        charts=charts,
    )


@admin_bp.route("/users/<int:user_id>/delete", methods=["POST"])
@admin_required
def delete_user(user_id: int):
    """Delete a non-admin user and cascade to their skills, requests, and reports."""
    target = db.session.get(User, user_id)
    if target is None:
        abort(404)
    if target.is_admin or target.id == current_user.id:
        flash("Administrator accounts cannot be deleted here.", "warning")
        return redirect(url_for("admin.dashboard"))

    email = target.email
    db.session.delete(target)
    db.session.commit()
    flash(f"Removed student account {email}.", "info")
    return redirect(url_for("admin.dashboard"))


@admin_bp.route("/skills/<int:skill_id>/delete", methods=["POST"])
@admin_required
def delete_skill(skill_id: int):
    """Moderate and remove an inappropriate or spam skill listing."""
    skill = db.session.get(UserSkill, skill_id)
    if skill is None:
        abort(404)

    name = skill.skill_name
    db.session.delete(skill)
    db.session.commit()
    flash(f'Removed skill listing "{name}".', "info")
    return redirect(url_for("admin.dashboard"))


@admin_bp.route("/reports/<int:report_id>/update", methods=["POST"])
@admin_required
def update_report(report_id: int):
    """Resolve or dismiss a user-submitted moderation report."""
    report = db.session.get(Report, report_id)
    if report is None:
        abort(404)

    new_status = (request.form.get("status") or "").strip().lower()
    if new_status not in ("open", "resolved", "dismissed"):
        flash("Invalid report status.", "danger")
        return redirect(url_for("admin.dashboard"))

    report.status = new_status
    report.admin_notes = (request.form.get("admin_notes") or "").strip()
    db.session.commit()
    flash(f"Report #{report.id} marked as {new_status}.", "success")
    return redirect(url_for("admin.dashboard"))
