"""Authentication blueprint handling registration, login, logout, and account deletion."""

from urllib.parse import urljoin, urlparse

from flask import (
    Blueprint,
    current_app,
    flash,
    redirect,
    render_template,
    request,
    session,
    url_for,
)
from flask_login import current_user, login_required, login_user, logout_user

from app import db
from app.forms import LoginForm, RegisterForm
from app.models import User

auth_bp = Blueprint("auth", __name__)


def is_allowed_domain(email: str) -> bool:
    """Return True only when the email address belongs to ALLOWED_EMAIL_DOMAIN."""
    cleaned = (email or "").strip().lower()
    allowed_domain = current_app.config.get("ALLOWED_EMAIL_DOMAIN", "gmail.com").lower()
    if "@" not in cleaned:
        return False
    local_part, domain_part = cleaned.rsplit("@", 1)
    return bool(local_part) and domain_part == allowed_domain


def _is_safe_redirect_url(target: str | None) -> bool:
    """Prevent open-redirect attacks when forwarding users to a 'next' URL."""
    if not target:
        return False
    ref_url = urlparse(request.host_url)
    test_url = urlparse(urljoin(request.host_url, target))
    return test_url.scheme in ("http", "https") and ref_url.netloc == test_url.netloc


@auth_bp.route("/register", methods=["GET", "POST"])
def register():
    """Register a new student account restricted to the configured email domain."""
    if current_user.is_authenticated:
        return redirect(url_for("main.dashboard"))

    form = RegisterForm()
    allowed_domain = current_app.config.get("ALLOWED_EMAIL_DOMAIN", "gmail.com")

    if form.validate_on_submit():
        email = form.email.data.strip().lower()

        if User.query.filter_by(email=email).first():
            flash("An account with that email already exists. Please sign in.", "warning")
            return render_template(
                "register.html", form=form, allowed_domain=allowed_domain
            )

        user = User(
            email=email,
            full_name=form.full_name.data.strip(),
            department=form.department.data,
            semester=int(form.semester.data),
            bio="",
            consent_given=bool(form.consent_given.data),
            is_admin=False,
        )
        user.set_password(form.password.data)
        user.set_availability(["Saturday Mornings"])

        db.session.add(user)
        db.session.commit()

        login_user(user)
        flash(
            "Welcome to SkillLoop! Complete your skills and availability to get matched.",
            "success",
        )
        return redirect(url_for("main.profile"))

    return render_template("register.html", form=form, allowed_domain=allowed_domain)


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    """Authenticate an existing student or admin account."""
    if current_user.is_authenticated:
        return redirect(url_for("main.dashboard"))

    form = LoginForm()
    allowed_domain = current_app.config.get("ALLOWED_EMAIL_DOMAIN", "gmail.com")

    if form.validate_on_submit():
        email = form.email.data.strip().lower()
        user = User.query.filter_by(email=email).first()

        if user is None or not user.check_password(form.password.data):
            flash("Invalid email or password. Please try again.", "danger")
            return render_template(
                "login.html", form=form, allowed_domain=allowed_domain
            )

        if not is_allowed_domain(user.email):
            flash(
                f"Access is restricted to @{allowed_domain} accounts.",
                "danger",
            )
            return render_template(
                "login.html", form=form, allowed_domain=allowed_domain
            )

        login_user(user, remember=bool(form.remember.data))
        flash(f"Welcome back, {user.full_name.split()[0]}!", "success")

        next_page = request.args.get("next")
        if next_page and _is_safe_redirect_url(next_page):
            return redirect(next_page)
        return redirect(url_for("main.dashboard"))

    return render_template("login.html", form=form, allowed_domain=allowed_domain)


@auth_bp.route("/logout", methods=["POST"])
@login_required
def logout():
    """Sign out the current user via CSRF-protected POST."""
    logout_user()
    flash("You have been signed out cleanly.", "info")
    return redirect(url_for("main.landing"))


@auth_bp.route("/account/delete", methods=["POST"])
@login_required
def delete_account():
    """Permanently delete the logged-in user and cascade to all associated records."""
    user = db.session.get(User, current_user.id)
    if user is None:
        logout_user()
        return redirect(url_for("main.landing"))

    logout_user()
    db.session.delete(user)
    db.session.commit()
    session.clear()

    flash(
        "Your SkillLoop account and all associated skills, requests, and reports have been permanently deleted.",
        "info",
    )
    return redirect(url_for("main.landing"))
