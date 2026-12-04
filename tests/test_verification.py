"""Stage 6 pytest suite verifying starter skill quizzes, Verified badges, session ratings, and contribution score."""

import pytest

from app import create_app, db
from app.models import ExchangeRequest, User, UserSkill
from app.quizzes import QUIZ_BANK, compute_user_progress
from config import Config, TestConfig


@pytest.fixture()
def quiz_client():
    """Create a logged-in student with an offered Python skill."""
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        student = User(
            email=f"learner.one@{Config.ALLOWED_EMAIL_DOMAIN}",
            full_name="Learner One",
            department="CSE",
            semester=5,
            consent_given=True,
        )
        student.set_password("Student@123")

        peer = User(
            email=f"mentor.two@{Config.ALLOWED_EMAIL_DOMAIN}",
            full_name="Mentor Two",
            department="ECE",
            semester=6,
            consent_given=True,
        )
        peer.set_password("Student@123")

        db.session.add_all([student, peer])
        db.session.flush()

        skill = UserSkill(
            user_id=student.id,
            skill_name="python3",
            normalized_name="python",
            skill_type="offer",
            proficiency="Intermediate",
            is_verified=False,
        )
        db.session.add(skill)
        db.session.commit()

        client = app.test_client()
        client.post(
            "/login",
            data={"email": student.email, "password": "Student@123"},
            follow_redirects=True,
        )
        yield client, student.id, peer.id, skill.id
        db.session.remove()
        db.drop_all()


def test_quiz_fail_keeps_self_reported_and_pass_grants_verified(quiz_client):
    """Scoring < 4/5 keeps skill Self-Reported; scoring >= 4/5 awards Verified badge."""
    client, _student_id, _peer_id, skill_id = quiz_client
    questions = QUIZ_BANK["python"]["questions"]

    # Submit wrong answers (0/5)
    wrong_payload = {
        f"q_{i}": str((q["answer"] + 1) % 4) for i, q in enumerate(questions)
    }
    fail_res = client.post("/quizzes/python", data=wrong_payload, follow_redirects=True)
    assert fail_res.status_code == 200
    assert db.session.get(UserSkill, skill_id).is_verified is False
    assert db.session.get(UserSkill, skill_id).verification_label == "Self-Reported"

    # Submit 5/5 correct answers
    pass_payload = {f"q_{i}": str(q["answer"]) for i, q in enumerate(questions)}
    pass_res = client.post("/quizzes/python", data=pass_payload, follow_redirects=True)
    assert pass_res.status_code == 200
    skill = db.session.get(UserSkill, skill_id)
    assert skill.is_verified is True
    assert skill.quiz_score == 5
    assert skill.verification_label == "Verified"


def test_completed_session_rating_updates_progress_score(quiz_client):
    """Rating a completed session updates Skill Contribution Score and unlocks badges."""
    client, student_id, peer_id, skill_id = quiz_client

    # Verify the Python skill directly first
    skill = db.session.get(UserSkill, skill_id)
    skill.is_verified = True

    req = ExchangeRequest(
        sender_id=student_id,
        receiver_id=peer_id,
        offered_skill="python3",
        wanted_skill="Embedded-C",
        status="completed",
    )
    db.session.add(req)
    db.session.commit()

    rate_res = client.post(
        f"/sessions/{req.id}/rate",
        data={"rating": "5", "feedback": "Excellent session!"},
        follow_redirects=True,
    )
    assert rate_res.status_code == 200
    assert db.session.get(ExchangeRequest, req.id).rating == 5

    student = db.session.get(User, student_id)
    progress = compute_user_progress(student)
    # 1 completed (20) + avg rating 5.0 * 10 (50) + 1 verified (15) = 85.0
    assert progress["contribution_score"] == 85.0
    assert progress["earned_count"] >= 4

    prog_res = client.get("/progress")
    assert prog_res.status_code == 200
    assert b"85.0" in prog_res.data
    assert b"5-Star Educator" in prog_res.data
