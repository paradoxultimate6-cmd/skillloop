"""Central configuration for the SkillLoop Flask application and ML engine."""

import os
import secrets

# Absolute path to the project root folder so SQLite paths always resolve reliably.
BASE_DIR = os.path.abspath(os.path.dirname(__file__))


class Config:
    """Default configuration shared across development and production."""

    # Read secret key from environment variable; fall back to a random per-process key.
    SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)

    # SQLite database stored inside the local data/ directory.
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL",
        f"sqlite:///{os.path.join(BASE_DIR, 'data', 'skillloop.db')}",
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Enforce strict campus/user domain restriction for registration & profile access.
    ALLOWED_EMAIL_DOMAIN = os.environ.get("ALLOWED_EMAIL_DOMAIN", "gmail.com")

    # Supported college departments, skill proficiencies, and weekly time slots.
    DEPARTMENTS = ["ECE", "CSE", "ISE", "Mechanical", "Civil"]
    PROFICIENCY_LEVELS = ["Beginner", "Intermediate", "Advanced"]
    AVAILABILITY_SLOTS = [
        "Weekday Mornings",
        "Weekday Afternoons",
        "Weekday Evenings",
        "Saturday Mornings",
        "Saturday Evenings",
        "Sunday Mornings",
        "Sunday Evenings",
    ]

    # Weights used by the Stage 3 ML matching engine (sum = 1.0).
    MATCH_WEIGHTS = {
        "reciprocal_skill": 0.55,
        "proficiency_fit": 0.20,
        "availability_overlap": 0.15,
        "department_diversity": 0.10,
    }
    TOP_K_MATCHES = 10

    # Enable CSRF protection on all forms by default.
    WTF_CSRF_ENABLED = True


class TestConfig(Config):
    """Isolated configuration used by the automated pytest suite."""

    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    WTF_CSRF_ENABLED = False
