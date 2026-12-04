"""Stage 8 pytest suite verifying @admin_required access control, moderation actions, and custom error pages."""

import pytest

from app import create_app, db
from app.models import Report, User, UserSkill
from config import Config, TestConfig


@pytest.fixture()
def admin_env():
    """Set up an admin account, two student accounts, a skill listing, and a report."""
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()

        admin = User(
            email=f"admin@{Config.ALLOWED_EMAIL_DOMAIN}",
            full_name="Admin User",
            department="CSE",
            semester=8,
            consent_given=True,
            is_admin=True,
        )
        admin.set_password("Admin@123")

        student = User(
            email=f"student1@{Config.ALLOWED_EMAIL_DOMAIN}",
            full_name="Student One",
            department="ECE",
            semester=4,
            consent_given=True,
            is_admin=False,
        )
        student.set_password("Student@123")

        reporter = User(
            email=f"reporter@{Config.ALLOWED_EMAIL_DOMAIN}",
            full_name="Reporter Two",
            department="ISE",
            semester=5,
            consent_given=True,
            is_admin=False,
        )
        reporter.set_password("Student@123")

        db.session.add_all([admin, student, reporter])
        db.session.flush()

        skill = UserSkill(
            user_id=student.id,
            skill_name="Spam Skill",
            normalized_name="spam skill",
            skill_type="offer",
            proficiency="Advanced",
        )
        report = Report(
            reporter_id=reporter.id,
            reported_user_id=student.id,
            reason="Suspicious listing",
            status="open",
        )
        db.session.add_all([skill, report])
        db.session.commit()

        yield app.test_client(), admin.email, student.email, student.id, skill.id, report.id
        db.session.remove()
        db.drop_all()


def test_non_admin_blocked_from_admin_console(admin_env):
    """Regular students must receive HTTP 403 on admin routes."""
    client, _admin_email, student_email, _sid, skill_id, report_id = admin_env

    client.post(
        "/login",
        data={"email": student_email, "password": "Student@123"},
        follow_redirects=True,
    )

    assert client.get("/admin/").status_code == 403
    assert client.post(f"/admin/skills/{skill_id}/delete").status_code == 403
    assert (
        client.post(
            f"/admin/reports/{report_id}/update", data={"status": "resolved"}
        ).status_code
        == 403
    )


def test_admin_moderation_workflow_and_custom_404(admin_env):
    """Admin can view charts, resolve reports, remove skills, and delete student accounts."""
    client, admin_email, student_email, student_id, skill_id, report_id = admin_env

    client.post(
        "/login",
        data={"email": admin_email, "password": "Admin@123"},
        follow_redirects=True,
    )

    dash_res = client.get("/admin/")
    assert dash_res.status_code == 200
    assert b"Admin Moderation" in dash_res.data

    # Resolve report
    rep_res = client.post(
        f"/admin/reports/{report_id}/update",
        data={"status": "resolved", "admin_notes": "Checked and resolved."},
        follow_redirects=True,
    )
    assert rep_res.status_code == 200
    report = db.session.get(Report, report_id)
    assert report.status == "resolved"
    assert report.admin_notes == "Checked and resolved."

    # Remove flagged skill listing
    skill_res = client.post(f"/admin/skills/{skill_id}/delete", follow_redirects=True)
    assert skill_res.status_code == 200
    assert db.session.get(UserSkill, skill_id) is None

    # Delete student account
    user_res = client.post(f"/admin/users/{student_id}/delete", follow_redirects=True)
    assert user_res.status_code == 200
    assert User.query.filter_by(email=student_email).first() is None

    # Custom 404 page
    not_found = client.get("/nonexistent-skillloop-page")
    assert not_found.status_code == 404
    assert b"404" in not_found.data
