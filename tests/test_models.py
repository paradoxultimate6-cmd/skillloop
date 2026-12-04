"""Stage 1 pytest suite verifying SQLAlchemy models, cascades, and seed data."""

import pytest

from app import create_app, db
from app.models import ExchangeRequest, Report, User, UserSkill
from config import Config, TestConfig
from seed import seed_database


@pytest.fixture()
def app_ctx():
    """Provide an isolated in-memory SQLite Flask application context per test."""
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


def test_user_password_hashing_and_availability(app_ctx):
    """Verify Werkzeug password hashing and JSON availability helpers."""
    user = User(
        email=f"test.student@{Config.ALLOWED_EMAIL_DOMAIN}",
        full_name="Test Student",
        department="CSE",
        semester=4,
        consent_given=True,
    )
    user.set_password("Student@123")
    user.set_availability(["Weekday Evenings", "Saturday Mornings"])

    db.session.add(user)
    db.session.commit()

    assert user.password_hash != "Student@123"
    assert user.check_password("Student@123") is True
    assert user.check_password("WrongPassword") is False
    assert user.get_availability() == ["Weekday Evenings", "Saturday Mornings"]


def test_seed_database_counts_and_departments(app_ctx):
    """Verify seed.py creates 1 admin, 60 students (12 per dept), and messy skills."""
    summary = seed_database(reset=True)

    assert summary["admins"] == 1
    assert summary["students"] == 60
    assert summary["users"] == 61
    assert summary["exchange_requests"] == 6
    assert summary["reports"] == 2

    admin = User.query.filter_by(is_admin=True).first()
    assert admin is not None
    assert admin.email == f"admin@{Config.ALLOWED_EMAIL_DOMAIN}"
    assert admin.check_password("Admin@123") is True

    for dept in Config.DEPARTMENTS:
        dept_count = User.query.filter_by(department=dept, is_admin=False).count()
        assert dept_count == 12

    # Verify messy skill spellings were intentionally seeded for Stage 3 normalization.
    raw_names = {skill.skill_name for skill in UserSkill.query.all()}
    expected_messy_variants = {"embedded c", "Embedded-C", "python3", "ReactJS", "solid works", "staad.pro"}
    assert expected_messy_variants.issubset(raw_names)


def test_seeded_students_have_offers_and_wants(app_ctx):
    """Verify every seeded student has valid offered skills, wanted skills, and domain email."""
    seed_database(reset=True)
    students = User.query.filter_by(is_admin=False).all()
    assert len(students) == 60

    for student in students:
        assert student.email.endswith(f"@{Config.ALLOWED_EMAIL_DOMAIN}")
        assert student.check_password("Student@123") is True
        assert student.consent_given is True
        assert len(student.offered_skills) >= 2
        assert len(student.wanted_skills) >= 2
        assert len(student.get_availability()) >= 2


def test_user_deletion_cascades_to_related_records(app_ctx):
    """Verify deleting a user cascades cleanly to skills, requests, and reports."""
    alice = User(
        email=f"alice@{Config.ALLOWED_EMAIL_DOMAIN}",
        full_name="Alice Rao",
        department="CSE",
        semester=5,
        consent_given=True,
    )
    alice.set_password("Student@123")

    bob = User(
        email=f"bob@{Config.ALLOWED_EMAIL_DOMAIN}",
        full_name="Bob Menon",
        department="ECE",
        semester=5,
        consent_given=True,
    )
    bob.set_password("Student@123")

    db.session.add_all([alice, bob])
    db.session.flush()

    skill = UserSkill(
        user_id=alice.id,
        skill_name="python3",
        normalized_name="python3",
        skill_type="offer",
        proficiency="Advanced",
    )
    req = ExchangeRequest(
        sender_id=alice.id,
        receiver_id=bob.id,
        offered_skill="python3",
        wanted_skill="Embedded-C",
        status="pending",
    )
    report = Report(
        reporter_id=bob.id,
        reported_user_id=alice.id,
        reason="Test moderation entry",
    )
    db.session.add_all([skill, req, report])
    db.session.commit()

    assert UserSkill.query.filter_by(user_id=alice.id).count() == 1
    assert ExchangeRequest.query.count() == 1
    assert Report.query.count() == 1

    # Deleting Alice must cascade and remove her skills, sent request, and report targeting her.
    db.session.delete(alice)
    db.session.commit()

    assert User.query.filter_by(email=alice.email).first() is None
    assert UserSkill.query.filter_by(user_id=alice.id).count() == 0
    assert ExchangeRequest.query.count() == 0
    assert Report.query.count() == 0
