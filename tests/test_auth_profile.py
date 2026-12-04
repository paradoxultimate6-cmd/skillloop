"""Stage 2 pytest suite verifying authentication, domain gating, consent, profile editing, privacy, and account deletion."""

import pytest

from app import create_app, db
from app.models import ExchangeRequest, Report, User, UserSkill
from config import Config, TestConfig


@pytest.fixture()
def client():
    """Create a Flask test client backed by an isolated in-memory database."""
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def _register_user(
    client,
    email: str | None = None,
    password: str = "Student@123",
    consent: bool = True,
):
    """Helper to submit the registration form."""
    if email is None:
        email = f"ananya.test@{Config.ALLOWED_EMAIL_DOMAIN}"
    payload = {
        "full_name": "Ananya Test",
        "email": email,
        "department": "CSE",
        "semester": "4",
        "password": password,
        "confirm_password": password,
    }
    if consent:
        payload["consent_given"] = "y"
    return client.post("/register", data=payload, follow_redirects=True)


def test_landing_page_loads(client):
    """Verify the public landing page renders cleanly."""
    response = client.get("/")
    assert response.status_code == 200
    assert b"Learn Something New. Teach Something You Know. Grow Together." in response.data


def test_register_rejects_disallowed_email_domain(client):
    """Registration must reject emails outside ALLOWED_EMAIL_DOMAIN."""
    response = _register_user(client, email="outsider@yahoo.com", consent=True)
    assert response.status_code == 200
    assert b"restricted to" in response.data
    assert User.query.filter_by(email="outsider@yahoo.com").first() is None


def test_register_requires_consent_checkbox(client):
    """Registration must reject submissions where consent_given is unchecked."""
    email = f"noconsent@{Config.ALLOWED_EMAIL_DOMAIN}"
    response = _register_user(client, email=email, consent=False)
    assert response.status_code == 200
    assert b"consent" in response.data.lower()
    assert User.query.filter_by(email=email).first() is None


def test_register_login_logout_flow(client):
    """Verify full register -> logout -> login -> protected dashboard flow."""
    email = f"rohan.kumar@{Config.ALLOWED_EMAIL_DOMAIN}"
    reg_res = _register_user(client, email=email, consent=True)
    assert reg_res.status_code == 200
    assert b"My Profile" in reg_res.data

    user = User.query.filter_by(email=email).first()
    assert user is not None
    assert user.consent_given is True

    # Logout via POST
    logout_res = client.post("/logout", follow_redirects=True)
    assert logout_res.status_code == 200
    assert b"signed out" in logout_res.data.lower()

    # Protected route redirects when logged out
    dash_anon = client.get("/dashboard", follow_redirects=False)
    assert dash_anon.status_code == 302
    assert "/login" in dash_anon.headers["Location"]

    # Wrong password rejected
    bad_login = client.post(
        "/login",
        data={"email": email, "password": "WrongPassword"},
        follow_redirects=True,
    )
    assert b"Invalid email or password" in bad_login.data

    # Valid login succeeds
    good_login = client.post(
        "/login",
        data={"email": email, "password": "Student@123"},
        follow_redirects=True,
    )
    assert good_login.status_code == 200
    assert b"Welcome back" in good_login.data


def test_profile_edit_and_skill_management(client):
    """Verify editing bio, department, availability, and adding/removing skills."""
    email = f"meera.iyer@{Config.ALLOWED_EMAIL_DOMAIN}"
    _register_user(client, email=email, consent=True)

    # Update profile details and availability
    update_res = client.post(
        "/profile",
        data={
            "full_name": "Meera Iyer",
            "department": "ECE",
            "semester": "6",
            "bio": "Interested in embedded hardware and Python automation.",
            "availability": ["Weekday Evenings", "Saturday Mornings"],
        },
        follow_redirects=True,
    )
    assert update_res.status_code == 200
    assert b"Profile and availability updated" in update_res.data

    user = User.query.filter_by(email=email).first()
    assert user.department == "ECE"
    assert user.semester == 6
    assert user.get_availability() == ["Weekday Evenings", "Saturday Mornings"]

    # Add an offered skill and a wanted skill
    client.post(
        "/profile/skills/add",
        data={"skill_name": "Embedded-C", "skill_type": "offer", "proficiency": "Advanced"},
        follow_redirects=True,
    )
    client.post(
        "/profile/skills/add",
        data={"skill_name": "Python", "skill_type": "want", "proficiency": "Beginner"},
        follow_redirects=True,
    )

    assert len(user.offered_skills) == 1
    assert user.offered_skills[0].skill_name == "Embedded-C"
    assert user.offered_skills[0].is_verified is False
    assert len(user.wanted_skills) == 1

    # Delete offered skill
    skill_id = user.offered_skills[0].id
    del_res = client.post(f"/profile/skills/{skill_id}/delete", follow_redirects=True)
    assert del_res.status_code == 200
    assert UserSkill.query.get(skill_id) is None


def test_contact_email_hidden_until_request_accepted(client):
    """Peer email must remain hidden until an ExchangeRequest is accepted."""
    peer = User(
        email=f"peer.student@{Config.ALLOWED_EMAIL_DOMAIN}",
        full_name="Peer Student",
        department="Mechanical",
        semester=5,
        consent_given=True,
    )
    peer.set_password("Student@123")
    db.session.add(peer)
    db.session.commit()

    viewer_email = f"viewer.student@{Config.ALLOWED_EMAIL_DOMAIN}"
    _register_user(client, email=viewer_email, consent=True)
    viewer = User.query.filter_by(email=viewer_email).first()

    # Before acceptance, email must not appear on the peer profile page
    res_before = client.get(f"/students/{peer.id}")
    assert res_before.status_code == 200
    assert peer.email.encode() not in res_before.data
    assert b"Hidden until an exchange request is mutually accepted" in res_before.data

    # Create an accepted exchange request between viewer and peer
    req = ExchangeRequest(
        sender_id=viewer.id,
        receiver_id=peer.id,
        offered_skill="Python",
        wanted_skill="SolidWorks",
        status="accepted",
    )
    db.session.add(req)
    db.session.commit()

    res_after = client.get(f"/students/{peer.id}")
    assert res_after.status_code == 200
    assert peer.email.encode() in res_after.data


def test_delete_account_cascades_all_user_data(client):
    """Deleting account must remove user, skills, requests, and reports and clear session."""
    email = f"delete.me@{Config.ALLOWED_EMAIL_DOMAIN}"
    _register_user(client, email=email, consent=True)
    user = User.query.filter_by(email=email).first()

    other = User(
        email=f"other.peer@{Config.ALLOWED_EMAIL_DOMAIN}",
        full_name="Other Peer",
        department="ISE",
        semester=4,
        consent_given=True,
    )
    other.set_password("Student@123")
    db.session.add(other)
    db.session.flush()

    db.session.add(
        UserSkill(
            user_id=user.id,
            skill_name="ReactJS",
            normalized_name="reactjs",
            skill_type="offer",
            proficiency="Intermediate",
        )
    )
    db.session.add(
        ExchangeRequest(
            sender_id=user.id,
            receiver_id=other.id,
            offered_skill="ReactJS",
            wanted_skill="AutoCAD",
            status="pending",
        )
    )
    db.session.add(
        Report(
            reporter_id=user.id,
            reported_user_id=other.id,
            reason="Test report",
        )
    )
    db.session.commit()

    res = client.post("/account/delete", follow_redirects=True)
    assert res.status_code == 200
    assert b"permanently deleted" in res.data.lower()

    assert User.query.filter_by(email=email).first() is None
    assert UserSkill.query.filter_by(user_id=user.id).count() == 0
    assert ExchangeRequest.query.count() == 0
    assert Report.query.count() == 0

    # Session must no longer have access to protected pages
    dash_res = client.get("/dashboard", follow_redirects=False)
    assert dash_res.status_code == 302
