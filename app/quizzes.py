"""Starter skill verification quizzes, contribution score, and milestone badges."""

from sqlalchemy import or_

from app.models import ExchangeRequest, User
from ml.normalizer import normalize_skill

PASSING_SCORE = 4  # Minimum 4 out of 5 required to earn a "Verified" badge.

QUIZ_BANK: dict[str, dict] = {
    "python": {
        "slug": "python",
        "title": "Python Programming",
        "normalized_aliases": {"python", "python data analysis", "flask"},
        "description": "Verify foundational Python syntax, data structures, and functions.",
        "questions": [
            {
                "prompt": "Which Python data type is immutable once created?",
                "options": ["list", "dict", "tuple", "set"],
                "answer": 2,
            },
            {
                "prompt": "What does `[x * 2 for x in range(3)]` evaluate to?",
                "options": ["[0, 2, 4]", "[2, 4, 6]", "[0, 1, 2]", "(0, 2, 4)"],
                "answer": 0,
            },
            {
                "prompt": "Which keyword is used to handle an exception in Python?",
                "options": ["catch", "except", "rescue", "error"],
                "answer": 1,
            },
            {
                "prompt": "What is the time complexity of looking up a key in a Python dict on average?",
                "options": ["O(n)", "O(log n)", "O(1)", "O(n^2)"],
                "answer": 2,
            },
            {
                "prompt": "Which built-in function returns pairs of (index, value) while iterating?",
                "options": ["zip()", "enumerate()", "items()", "range()"],
                "answer": 1,
            },
        ],
    },
    "embedded-c": {
        "slug": "embedded-c",
        "title": "Embedded C",
        "normalized_aliases": {"embedded c", "arduino"},
        "description": "Verify microcontroller registers, bitwise operations, and volatile memory concepts.",
        "questions": [
            {
                "prompt": "Why is the `volatile` keyword used on hardware register pointers in Embedded C?",
                "options": [
                    "To allocate heap memory",
                    "To prevent compiler optimizations from caching the value",
                    "To make the variable read-only",
                    "To increase clock speed",
                ],
                "answer": 1,
            },
            {
                "prompt": "Which bitwise expression sets bit 3 of an 8-bit register `REG` without altering other bits?",
                "options": ["REG |= (1 << 3);", "REG &= (1 << 3);", "REG ^= (1 << 3);", "REG = (1 << 3);"],
                "answer": 0,
            },
            {
                "prompt": "Which protocol uses SDA and SCL lines for two-wire serial communication?",
                "options": ["SPI", "UART", "I2C", "CAN"],
                "answer": 2,
            },
            {
                "prompt": "What does an Interrupt Service Routine (ISR) typically avoid doing?",
                "options": [
                    "Setting a short flag",
                    "Blocking delays or long heavy printing",
                    "Clearing the interrupt flag",
                    "Reading a status register",
                ],
                "answer": 1,
            },
            {
                "prompt": "Which C keyword stores a lookup table in flash/read-only memory rather than RAM?",
                "options": ["static", "extern", "const", "register"],
                "answer": 2,
            },
        ],
    },
    "autocad": {
        "slug": "autocad",
        "title": "AutoCAD",
        "normalized_aliases": {"autocad", "solidworks", "staad pro"},
        "description": "Verify 2D/3D drafting precision, layers, constraints, and plotting basics.",
        "questions": [
            {
                "prompt": "Which AutoCAD feature locks cursor movement strictly to horizontal and vertical axes?",
                "options": ["OSNAP", "ORTHO", "ARRAY", "FILLET"],
                "answer": 1,
            },
            {
                "prompt": "What is the primary purpose of organizing drawing entities into Layers?",
                "options": [
                    "To compress DWG file size only",
                    "To control visibility, color, linetype, and plotting by discipline",
                    "To convert 2D lines into solid meshes",
                    "To disable object snaps",
                ],
                "answer": 1,
            },
            {
                "prompt": "Which command creates a rounded corner of a specified radius between two lines?",
                "options": ["CHAMFER", "TRIM", "FILLET", "OFFSET"],
                "answer": 2,
            },
            {
                "prompt": "What does OSNAP (Object Snap) guarantee when drafting?",
                "options": [
                    "Exact geometric attachment to endpoints, midpoints, or centers",
                    "Automatic 3D rendering shadows",
                    "Automatic PDF export",
                    "Equal scale across viewports",
                ],
                "answer": 0,
            },
            {
                "prompt": "In AutoCAD, which space is primarily used to arrange title blocks and scaled viewports for printing?",
                "options": ["Model Space", "Paper / Layout Space", "Block Editor", "Command Line"],
                "answer": 1,
            },
        ],
    },
    "ui-ux-design": {
        "slug": "ui-ux-design",
        "title": "UI/UX Design",
        "normalized_aliases": {"ui ux design", "figma"},
        "description": "Verify usability heuristics, visual hierarchy, accessibility contrast, and wireframing.",
        "questions": [
            {
                "prompt": "What is the minimum WCAG AA contrast ratio recommended for normal body text?",
                "options": ["2.0 : 1", "3.0 : 1", "4.5 : 1", "10.0 : 1"],
                "answer": 2,
            },
            {
                "prompt": "Why should error states never rely on red color alone?",
                "options": [
                    "Red renders slowly on mobile GPUs",
                    "Color-blind users need text labels or icons to understand the state",
                    "CSS does not support red borders",
                    "Screen readers read color codes aloud",
                ],
                "answer": 1,
            },
            {
                "prompt": "Which stage of the design process focuses on low-cost structure before visual styling?",
                "options": ["Low-fidelity wireframing", "Final icon export", "Production minification", "Color grading"],
                "answer": 0,
            },
            {
                "prompt": "According to Fitts's Law, primary interactive targets on mobile should be:",
                "options": [
                    "Hidden inside tooltips",
                    "Sufficiently large (>= 44px) and easy to reach",
                    "Placed in 10px font links",
                    "Animated continuously",
                ],
                "answer": 1,
            },
            {
                "prompt": "What does consistent typographic hierarchy help users do immediately?",
                "options": [
                    "Distinguish headings, primary actions, and secondary metadata at a glance",
                    "Increase server database speed",
                    "Bypass form validation",
                    "Remove the need for navigation",
                ],
                "answer": 0,
            },
        ],
    },
    "machine-learning": {
        "slug": "machine-learning",
        "title": "Machine Learning",
        "normalized_aliases": {"machine learning", "data structures and algorithms"},
        "description": "Verify TF-IDF intuition, cosine similarity, train/test splitting, and evaluation metrics.",
        "questions": [
            {
                "prompt": "In TF-IDF, why does a word appearing in almost every document receive a lower weight?",
                "options": [
                    "Its Inverse Document Frequency (IDF) decreases",
                    "Its Term Frequency becomes negative",
                    "TF-IDF deletes stop-list files from disk",
                    "Cosine similarity ignores frequent words automatically",
                ],
                "answer": 0,
            },
            {
                "prompt": "What does Cosine Similarity measure between two TF-IDF vectors?",
                "options": [
                    "Euclidean distance in pixels",
                    "The cosine of the angle between their directions (scale-invariant)",
                    "The exact number of database rows",
                    "Training epoch count",
                ],
                "answer": 1,
            },
            {
                "prompt": "Why does SkillLoop combine forward and backward match scores with Harmonic Mean?",
                "options": [
                    "To make one-sided matches rank near the top",
                    "To ensure both students benefit—if either direction is 0, the score drops to 0",
                    "To multiply scores above 100%",
                    "To skip text normalization",
                ],
                "answer": 1,
            },
            {
                "prompt": "Which metric specifically rewards placing higher-relevance items at the very top of a ranked list?",
                "options": ["NDCG@K", "Mean Squared Error", "Accuracy", "K-Means Inertia"],
                "answer": 0,
            },
            {
                "prompt": "Why should data normalization or scaling parameters be fit only on training data?",
                "options": [
                    "To avoid data leakage from the test set",
                    "To double the dataset size",
                    "To eliminate the need for features",
                    "To guarantee 100% accuracy",
                ],
                "answer": 0,
            },
        ],
    },
}


def grade_quiz(slug: str, submitted_answers: dict[str, str]) -> dict | None:
    """Grade a submitted 5-MCQ quiz and return detailed pass/fail results."""
    quiz = QUIZ_BANK.get(slug)
    if quiz is None:
        return None

    correct_count = 0
    question_results = []
    for idx, q in enumerate(quiz["questions"]):
        raw_choice = submitted_answers.get(f"q_{idx}")
        try:
            chosen = int(raw_choice) if raw_choice is not None else -1
        except (TypeError, ValueError):
            chosen = -1

        is_correct = chosen == q["answer"]
        if is_correct:
            correct_count += 1
        question_results.append(
            {
                "prompt": q["prompt"],
                "chosen": chosen,
                "correct_index": q["answer"],
                "correct_text": q["options"][q["answer"]],
                "is_correct": is_correct,
            }
        )

    passed = correct_count >= PASSING_SCORE
    return {
        "slug": slug,
        "title": quiz["title"],
        "score": correct_count,
        "total": len(quiz["questions"]),
        "passed": passed,
        "question_results": question_results,
    }


def apply_quiz_verification(user: User, slug: str, score: int) -> list[str]:
    """Mark matching offered skills as Verified when the student scores >= 4/5."""
    quiz = QUIZ_BANK.get(slug)
    if quiz is None:
        return []

    verified_names: list[str] = []
    aliases = quiz["normalized_aliases"]
    passed = score >= PASSING_SCORE

    for skill in user.offered_skills:
        norm = normalize_skill(skill.skill_name)
        if norm in aliases or skill.normalized_name in aliases:
            skill.quiz_score = max(skill.quiz_score or 0, score)
            if passed:
                skill.is_verified = True
                verified_names.append(skill.skill_name)

    return verified_names


def compute_user_progress(user: User) -> dict:
    """Compute transparent Skill Contribution Score, rating averages, and milestone badges."""
    completed_requests = ExchangeRequest.query.filter(
        ExchangeRequest.status == "completed",
        or_(
            ExchangeRequest.sender_id == user.id,
            ExchangeRequest.receiver_id == user.id,
        ),
    ).all()

    # Count sessions where this user taught/participated and collect ratings received.
    ratings = [req.rating for req in completed_requests if req.rating is not None]
    avg_rating = round(sum(ratings) / len(ratings), 2) if ratings else 0.0
    verified_skills = [s for s in user.offered_skills if s.is_verified]
    completed_count = len(completed_requests)

    # Check cross-department collaborations.
    cross_dept_completed = sum(
        1
        for req in completed_requests
        if req.sender.department != req.receiver.department
    )

    # Transparent, deterministic formula easily explainable in a viva.
    contribution_score = round(
        (completed_count * 20) + (avg_rating * 10) + (len(verified_skills) * 15),
        1,
    )

    badges = [
        {
            "name": "First Verified Skill",
            "description": "Pass any 5-question starter quiz with at least 4/5.",
            "earned": len(verified_skills) >= 1,
        },
        {
            "name": "Active Peer Mentor",
            "description": "Complete at least 1 skill exchange session.",
            "earned": completed_count >= 1,
        },
        {
            "name": "Cross-Department Bridge",
            "description": "Complete an exchange with a peer from another department.",
            "earned": cross_dept_completed >= 1,
        },
        {
            "name": "5-Star Educator",
            "description": "Receive a 5-star rating on a completed exchange session.",
            "earned": any(r == 5 for r in ratings),
        },
        {
            "name": "Multi-Skill Verifier",
            "description": "Verify 2 or more distinct skills on your profile.",
            "earned": len(verified_skills) >= 2,
        },
    ]

    return {
        "completed_sessions": completed_count,
        "ratings_count": len(ratings),
        "avg_rating": avg_rating,
        "verified_count": len(verified_skills),
        "total_offered": len(user.offered_skills),
        "contribution_score": contribution_score,
        "badges": badges,
        "earned_count": sum(1 for b in badges if b["earned"]),
    }
