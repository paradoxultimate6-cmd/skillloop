"""Stage 5 pytest suite verifying Marketplace filtering, contact privacy, and request/session lifecycles."""

import pytest

from app import create_app, db
from app.models import ExchangeRequest, User, UserSkill
from config import Config, TestConfig


@pytest.fixture()
def app_client():
    """Set up two students with skills in an isolated in-memory database."""
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        alice = User(
            email=f"alice@{Config.ALLOWED_EMAIL_DOMAIN}",
            full_name="Alice CSE",
            department="CSE",
            semester=5,
            consent_given=True,
        )
        alice.set_password("Student@123")

        bob = User(
            email=f"bob.secret@{Config.ALLOWED_EMAIL_DOMAIN}",
            full_name="Bob ECE",
            department="ECE",
            semester=6,
            consent_given=True,
        )
        bob.set_password("Student@123")
        db.session.add_all([alice, bob])
        db.session.flush()

        db.session.add_all(
            [
                UserSkill(
                    user_id=alice.id,
                    skill_name="Python",
                    normalized_name="python",
                    skill_type="offer",
                    proficiency="Advanced",
                    is_verified=True,
                ),
                UserSkill(
                    user_id=bob.id,
                    skill_name="Embedded-C",
                    normalized_name="embedded c",
                    skill_type="offer",
                    proficiency="Advanced",
                    is_verified=True,
                ),
                UserSkill(
                    user_id=bob.id,
                    skill_name="PCB Design",
                    normalized_name="pcb design",
                    skill_type="offer",
                    proficiency="Beginner",
                    is_verified=False,
                ),
            ]
        )
        db.session.commit()
        yield app, app.test_client(), alice.email, bob.email
        db.session.remove()
        db.drop_all()


def _login(client, email: str):
    return client.post(
        "/login",
        data={"email": email, "password": "Student@123"},
        follow_redirects=True,
    )


def test_marketplace_filters_and_hides_contact_email(app_client):
    """Verify marketplace keyword/verified filters work and never leak peer emails."""
    _app, client, alice_email, bob_email = app_client
    _login(client, alice_email)

    res = client.get("/marketplace?department=ECE&verified_only=1")
    assert res.status_code == 200
    assert b"Embedded-C" in res.data
    assert b"PCB Design" not in res.data
    assert bob_email.encode() not in res.data


def test_request_acceptance_reveals_email_and_tracks_session(app_client):
    """Verify pending hides email, accept reveals email, and session completes."""
    _app, client, alice_email, bob_email = app_client
    alice = User.query.filter_by(email=alice_email).first()
    bob = User.query.filter_by(email=bob_email).first()

    _login(client, alice_email)
    send_res = client.post(
        "/requests/send",
        data={
            "receiver_id": str(bob.id),
            "offered_skill": "Python",
            "wanted_skill": "Embedded-C",
            "proposed_slot": "Saturday Mornings",
        },
        follow_redirects=True,
    )
    assert send_res.status_code == 200
    assert b"Exchange request sent" in send_res.data
    # Email must still be hidden while status is pending
    assert bob_email.encode() not in send_res.data

    req = ExchangeRequest.query.first()
    assert req.status == "pending"

    # Alice (sender) cannot accept her own sent request
    forbidden_res = client.post(
        f"/requests/{req.id}/respond",
        data={"action": "accept"},
        follow_redirects=False,
    )
    assert forbidden_res.status_code == 403

    # Log in as Bob (receiver) and accept
    client.post("/logout", follow_redirects=True)
    _login(client, bob_email)
    accept_res = client.post(
        f"/requests/{req.id}/respond",
        data={"action": "accept", "proposed_slot": "Saturday Evenings"},
        follow_redirects=True,
    )
    assert accept_res.status_code == 200
    assert alice_email.encode() in accept_res.data

    # Log back in as Alice and verify email + complete session
    client.post("/logout", follow_redirects=True)
    _login(client, alice_email)
    sessions_res = client.get("/sessions")
    assert bob_email.encode() in sessions_res.data

    complete_res = client.post(
        f"/sessions/{req.id}/complete", follow_redirects=True
    )
    assert complete_res.status_code == 200
    assert db.session.get(ExchangeRequest, req.id).status == "completed"
