"""SQLAlchemy database models for SkillLoop.

Models:
    - User: Registered college students and the campus administrator.
    - UserSkill: Skills a user can teach ('offer') or wants to learn ('want').
    - ExchangeRequest: Peer-to-peer skill swap requests, sessions, and ratings.
    - Report: Moderation flags submitted by users for admin review.
"""

from datetime import datetime, timezone
import json

from flask_login import UserMixin
from werkzeug.security import check_password_hash, generate_password_hash

from app import db


class User(UserMixin, db.Model):
    """Represents a student or administrator account on SkillLoop."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    department = db.Column(db.String(50), nullable=False)
    semester = db.Column(db.Integer, nullable=False, default=1)
    bio = db.Column(db.Text, nullable=False, default="")

    # Stored as a JSON list of availability slot strings (e.g. ["Saturday Mornings"]).
    availability = db.Column(db.Text, nullable=False, default="[]")

    consent_given = db.Column(db.Boolean, nullable=False, default=False)
    is_admin = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    # Cascading relationships so deleting a user removes all owned records cleanly.
    skills = db.relationship(
        "UserSkill",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    sent_requests = db.relationship(
        "ExchangeRequest",
        foreign_keys="ExchangeRequest.sender_id",
        back_populates="sender",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    received_requests = db.relationship(
        "ExchangeRequest",
        foreign_keys="ExchangeRequest.receiver_id",
        back_populates="receiver",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    reports_filed = db.relationship(
        "Report",
        foreign_keys="Report.reporter_id",
        back_populates="reporter",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    reports_received = db.relationship(
        "Report",
        foreign_keys="Report.reported_user_id",
        back_populates="reported_user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    def set_password(self, raw_password: str) -> None:
        """Hash and store a plaintext password securely using Werkzeug."""
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        """Verify a plaintext password against the stored password hash."""
        return check_password_hash(self.password_hash, raw_password)

    def get_availability(self) -> list[str]:
        """Return weekly availability slots as a Python list of strings."""
        try:
            slots = json.loads(self.availability or "[]")
            return slots if isinstance(slots, list) else []
        except json.JSONDecodeError:
            return []

    def set_availability(self, slots: list[str]) -> None:
        """Serialize a list of weekly availability slots into JSON text."""
        cleaned = [slot.strip() for slot in slots if isinstance(slot, str) and slot.strip()]
        self.availability = json.dumps(cleaned)

    @property
    def offered_skills(self) -> list["UserSkill"]:
        """Convenience helper returning skills this user teaches."""
        return [skill for skill in self.skills if skill.skill_type == "offer"]

    @property
    def wanted_skills(self) -> list["UserSkill"]:
        """Convenience helper returning skills this user wants to learn."""
        return [skill for skill in self.skills if skill.skill_type == "want"]

    def __repr__(self) -> str:
        return f"<User {self.email} ({self.department})>"


class UserSkill(db.Model):
    """Represents one offered or wanted skill belonging to a student."""

    __tablename__ = "user_skills"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # Original skill text entered by the student (may contain messy spelling).
    skill_name = db.Column(db.String(100), nullable=False)
    # Canonical normalized skill label populated/used by the ML pipeline.
    normalized_name = db.Column(db.String(100), nullable=False, index=True)
    # Must be either 'offer' (teach) or 'want' (learn).
    skill_type = db.Column(db.String(20), nullable=False)
    # Must be 'Beginner', 'Intermediate', or 'Advanced'.
    proficiency = db.Column(db.String(20), nullable=False, default="Beginner")
    # False -> 'Self-Reported'; True -> 'Verified' (after passing a Stage 6 quiz).
    is_verified = db.Column(db.Boolean, nullable=False, default=False)
    quiz_score = db.Column(db.Integer, nullable=True)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    user = db.relationship("User", back_populates="skills")

    @property
    def verification_label(self) -> str:
        """Return a human-readable verification label for the UI."""
        return "Verified" if self.is_verified else "Self-Reported"

    def __repr__(self) -> str:
        return f"<UserSkill {self.skill_type}: {self.skill_name} ({self.proficiency})>"


class ExchangeRequest(db.Model):
    """Represents a peer skill exchange proposal and session lifecycle."""

    __tablename__ = "exchange_requests"

    id = db.Column(db.Integer, primary_key=True)
    sender_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    receiver_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    offered_skill = db.Column(db.String(100), nullable=False)
    wanted_skill = db.Column(db.String(100), nullable=False)
    proposed_slot = db.Column(db.String(100), nullable=False, default="")
    message = db.Column(db.Text, nullable=False, default="")
    # Lifecycle states: 'pending', 'accepted', 'rejected', 'completed'.
    status = db.Column(db.String(20), nullable=False, default="pending", index=True)
    # Optional post-session feedback (1-5 star rating and comment).
    rating = db.Column(db.Integer, nullable=True)
    feedback = db.Column(db.Text, nullable=False, default="")
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    sender = db.relationship(
        "User", foreign_keys=[sender_id], back_populates="sent_requests"
    )
    receiver = db.relationship(
        "User", foreign_keys=[receiver_id], back_populates="received_requests"
    )

    def __repr__(self) -> str:
        return (
            f"<ExchangeRequest {self.sender_id}->{self.receiver_id} "
            f"[{self.status}]>"
        )


class Report(db.Model):
    """Represents a moderation report submitted against a user or skill listing."""

    __tablename__ = "reports"

    id = db.Column(db.Integer, primary_key=True)
    reporter_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reported_user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    reported_skill_id = db.Column(
        db.Integer,
        db.ForeignKey("user_skills.id", ondelete="SET NULL"),
        nullable=True,
    )
    reason = db.Column(db.Text, nullable=False)
    # Moderation states: 'open', 'resolved', 'dismissed'.
    status = db.Column(db.String(20), nullable=False, default="open", index=True)
    admin_notes = db.Column(db.Text, nullable=False, default="")
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    reporter = db.relationship(
        "User", foreign_keys=[reporter_id], back_populates="reports_filed"
    )
    reported_user = db.relationship(
        "User", foreign_keys=[reported_user_id], back_populates="reports_received"
    )
    reported_skill = db.relationship("UserSkill")

    def __repr__(self) -> str:
        return f"<Report #{self.id} status={self.status}>"
