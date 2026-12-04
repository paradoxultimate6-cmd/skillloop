"""Deterministic seed script for SkillLoop.

Generates:
    - 1 Admin account (admin@gmail.com / Admin@123)
    - 60 realistic student profiles across ECE, CSE, ISE, Mechanical, and Civil
      (12 per department, password: Student@123)
    - Deliberately messy skill spellings (e.g., 'embedded c', 'Embedded-C',
      'python3', 'ReactJS', 'solid works', 'staad.pro') to test ML skill
      normalization in Stage 3.
    - Sample ExchangeRequest and Report rows so all relationships are populated.
"""

import random

from app import create_app, db
from app.models import ExchangeRequest, Report, User, UserSkill
from config import Config
from ml.normalizer import normalize_skill

# Pools of realistic student first and last names for deterministic generation.
FIRST_NAMES = [
    "Aarav", "Ananya", "Rohan", "Diya", "Karthik", "Meera",
    "Vikram", "Sneha", "Siddharth", "Pooja", "Aditya", "Kavya",
    "Nikhil", "Ishita", "Pranav", "Shreya", "Varun", "Nandini",
    "Arjun", "Ritika", "Rahul", "Tanvi", "Harsh", "Sanya",
    "Manish", "Divya", "Akash", "Neha", "Dev", "Aishwarya",
]

LAST_NAMES = [
    "Sharma", "Nair", "Patel", "Reddy", "Iyer", "Verma",
    "Kulkarni", "Gupta", "Rao", "Menon", "Joshi", "Bhat",
    "Desai", "Kapoor", "Choudhary", "Mehta", "Malhotra", "Pillai",
    "Agarwal", "Saxena",
]

# Department-specific offered skills (intentionally includes messy spelling variants).
DEPARTMENT_OFFER_POOLS = {
    "ECE": [
        "embedded c",
        "Embedded-C",
        "Arduino Prototyping",
        "PCB Design",
        "Verilog HDL",
        "MATLAB Signal Processing",
        "IoT Sensors",
        "python3",
    ],
    "CSE": [
        "python3",
        "py",
        "ReactJS",
        "react.js",
        "dsa",
        "ml",
        "Machine Learning",
        "Flask Web Dev",
        "js",
        "SQL Databases",
    ],
    "ISE": [
        "ReactJS",
        "UI UX Design",
        "ui/ux",
        "js",
        "Python Data Analysis",
        "Git & GitHub",
        "Cloud Basics",
        "dsa",
        "Figma Prototyping",
    ],
    "Mechanical": [
        "solid works",
        "SolidWorks",
        "Auto CAD",
        "autocad",
        "ANSYS Simulation",
        "3D Printing",
        "Thermodynamics Tutoring",
        "python3",
    ],
    "Civil": [
        "staad.pro",
        "STAAD Pro",
        "Auto CAD",
        "autocad",
        "Revit BIM",
        "Surveying Basics",
        "Structural Analysis",
        "Excel Estimation",
    ],
}

# Cross-department wanted skill pools so students naturally form reciprocal matches.
WANT_SKILL_POOL = [
    "python3",
    "Embedded-C",
    "ReactJS",
    "Machine Learning",
    "ml",
    "solid works",
    "staad.pro",
    "Auto CAD",
    "UI UX Design",
    "PCB Design",
    "dsa",
    "js",
    "Flask Web Dev",
    "Figma Prototyping",
    "Verilog HDL",
]

DEPARTMENT_BIOS = {
    "ECE": [
        "Hardware tinkerer exploring microcontrollers, sensors, and edge computing.",
        "ECE undergrad passionate about embedded systems and signal processing.",
        "Building PCB layouts and robotics prototypes in the campus maker lab.",
    ],
    "CSE": [
        "Full-stack learner interested in backend APIs and applied machine learning.",
        "CSE student preparing for coding interviews and building open-source tools.",
        "Curious about NLP, data pipelines, and clean web architecture.",
    ],
    "ISE": [
        "ISE student focused on human-centered UI design and modern frontend apps.",
        "Love turning data into clear dashboards and interactive web experiences.",
        "Interested in product engineering, usability testing, and cloud basics.",
    ],
    "Mechanical": [
        "Mechanical undergrad working on CAD assemblies and rapid 3D prototyping.",
        "Formula student team member learning automation and Python scripting.",
        "Focused on structural simulation, CAD modeling, and manufacturing design.",
    ],
    "Civil": [
        "Civil engineering student designing sustainable structures in CAD and BIM.",
        "Interested in structural modeling, quantity estimation, and GIS tools.",
        "Exploring how Python automation can speed up civil design workflows.",
    ],
}


def _basic_clean(skill_name: str) -> str:
    """Normalize messy skill text using the Stage 3 ML synonym normalizer."""
    return normalize_skill(skill_name)


def seed_database(reset: bool = True) -> dict[str, int]:
    """Populate the database with 1 admin and 60 deterministic student profiles.

    Args:
        reset: If True, clears existing records before inserting seed data.

    Returns:
        Summary counts of inserted users, skills, exchange requests, and reports.
    """
    # Fixed random seed ensures reproducible profiles and messy skill spellings.
    random.seed(42)

    if reset:
        Report.query.delete()
        ExchangeRequest.query.delete()
        UserSkill.query.delete()
        User.query.delete()
        db.session.commit()

    # 1. Create the administrator account (email matches ALLOWED_EMAIL_DOMAIN).
    admin = User(
        email=f"admin@{Config.ALLOWED_EMAIL_DOMAIN}",
        full_name="SkillLoop Admin",
        department="CSE",
        semester=8,
        bio="Campus SkillLoop coordinator and platform moderator.",
        consent_given=True,
        is_admin=True,
    )
    admin.set_password("Admin@123")
    admin.set_availability(["Weekday Afternoons", "Saturday Mornings"])
    db.session.add(admin)

    # 2. Generate 60 student accounts (12 per department across 5 departments).
    students: list[User] = []
    student_counter = 0

    for dept in Config.DEPARTMENTS:
        offer_pool = DEPARTMENT_OFFER_POOLS[dept]
        bio_pool = DEPARTMENT_BIOS[dept]

        for idx in range(12):
            student_counter += 1
            first = FIRST_NAMES[(student_counter - 1) % len(FIRST_NAMES)]
            last = LAST_NAMES[(student_counter * 3 + idx) % len(LAST_NAMES)]
            email = f"{first.lower()}.{last.lower()}{student_counter}@{Config.ALLOWED_EMAIL_DOMAIN}"

            student = User(
                email=email,
                full_name=f"{first} {last}",
                department=dept,
                semester=random.randint(2, 8),
                bio=random.choice(bio_pool),
                consent_given=True,
                is_admin=False,
            )
            student.set_password("Student@123")
            student.set_availability(
                random.sample(Config.AVAILABILITY_SLOTS, k=random.randint(2, 4))
            )
            db.session.add(student)
            db.session.flush()  # Populate student.id before inserting skills.

            # Assign 2 or 3 offered skills from the student's department pool.
            num_offers = random.randint(2, 3)
            chosen_offers = random.sample(offer_pool, k=num_offers)
            offered_cleaned = {_basic_clean(s) for s in chosen_offers}

            for raw_skill in chosen_offers:
                proficiency = random.choice(Config.PROFICIENCY_LEVELS)
                # Mark ~25% of offered skills as verified for realistic starter variety.
                is_verified = random.random() < 0.25
                quiz_score = random.choice([4, 5]) if is_verified else None

                db.session.add(
                    UserSkill(
                        user_id=student.id,
                        skill_name=raw_skill,
                        normalized_name=_basic_clean(raw_skill),
                        skill_type="offer",
                        proficiency=proficiency,
                        is_verified=is_verified,
                        quiz_score=quiz_score,
                    )
                )

            # Assign 2 or 3 wanted skills that do not duplicate this student's offers.
            eligible_wants = [
                s for s in WANT_SKILL_POOL if _basic_clean(s) not in offered_cleaned
            ]
            num_wants = random.randint(2, 3)
            chosen_wants = random.sample(eligible_wants, k=num_wants)

            for raw_want in chosen_wants:
                db.session.add(
                    UserSkill(
                        user_id=student.id,
                        skill_name=raw_want,
                        normalized_name=_basic_clean(raw_want),
                        skill_type="want",
                        proficiency="Beginner",
                        is_verified=False,
                        quiz_score=None,
                    )
                )

            students.append(student)

    db.session.flush()

    # 3. Seed realistic ExchangeRequest records across the student cohort.
    sample_requests = [
        (0, 12, "Embedded-C", "python3", "Saturday Mornings", "completed", 5, "Great hands-on debugging session!"),
        (13, 1, "ReactJS", "PCB Design", "Weekday Evenings", "accepted", None, ""),
        (24, 36, "UI UX Design", "SolidWorks", "Saturday Evenings", "pending", None, ""),
        (37, 48, "solid works", "staad.pro", "Sunday Mornings", "completed", 4, "Very clear modeling walkthrough."),
        (14, 25, "Machine Learning", "Figma Prototyping", "Weekday Evenings", "pending", None, ""),
        (49, 15, "Auto CAD", "Flask Web Dev", "Sunday Evenings", "rejected", None, ""),
    ]

    for s_idx, r_idx, offered, wanted, slot, status, rating, feedback in sample_requests:
        req = ExchangeRequest(
            sender_id=students[s_idx].id,
            receiver_id=students[r_idx].id,
            offered_skill=offered,
            wanted_skill=wanted,
            proposed_slot=slot,
            message=f"Hi {students[r_idx].full_name.split()[0]}, would you like to swap {offered} for {wanted}?",
            status=status,
            rating=rating,
            feedback=feedback,
        )
        db.session.add(req)

    # 4. Seed 2 moderation reports for future admin workflow verification.
    db.session.add(
        Report(
            reporter_id=students[2].id,
            reported_user_id=students[18].id,
            reason="Listing proficiency marked Advanced without clear portfolio details.",
            status="open",
        )
    )
    db.session.add(
        Report(
            reporter_id=students[30].id,
            reported_user_id=students[44].id,
            reason="Duplicate skill listing submitted by mistake.",
            status="resolved",
            admin_notes="Reviewed and cleaned up duplicate entry.",
        )
    )

    db.session.commit()

    return {
        "users": User.query.count(),
        "students": User.query.filter_by(is_admin=False).count(),
        "admins": User.query.filter_by(is_admin=True).count(),
        "skills": UserSkill.query.count(),
        "exchange_requests": ExchangeRequest.query.count(),
        "reports": Report.query.count(),
    }


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        summary = seed_database(reset=True)
        print("SkillLoop database seeded successfully:")
        for key, value in summary.items():
            print(f"  - {key}: {value}")
