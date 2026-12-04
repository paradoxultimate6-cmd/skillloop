# SkillLoop

> **Learn Something New. Teach Something You Know. Grow Together.**

SkillLoop is an AI/ML-powered peer-to-peer skill exchange web application built for college students using 100% free, open-source Python libraries (zero paid APIs). Designed as a complete Intelligent Systems & Machine Learning mini-project, it combines interpretable NLP matching, offline ablation evaluation, skill verification quizzes, and NetworkX barter-cycle discovery inside a clean Flask web application.

---

## Complete Feature & Architecture Overview (Stages 1–8 Complete)

- **`app/`** — Modular Flask web layer:
  - `app/__init__.py` — Application factory, SQLite foreign-key pragma, LoginManager, CSRFProtect, blueprint registration, and custom `403`/`404` handlers.
  - `app/models.py` — SQLAlchemy ORM models (`User`, `UserSkill`, `ExchangeRequest`, `Report`) with Werkzeug password hashing and cascading deletes.
  - `app/forms.py` — Flask-WTF forms enforcing `@gmail.com` domain validation and mandatory data-use consent.
  - `app/auth.py` — Registration, login, logout, and permanent "Delete My Account & Data" cascade.
  - `app/routes.py` — Landing page, Dashboard, Profile & Skill management, AI Matches, Evaluation viewer, Marketplace (with Verified-only filter), Requests, Sessions, Quizzes, Progress & Badges, and Network Graph.
  - `app/quizzes.py` — 5 starter 5-MCQ quizzes (`Python`, `Embedded C`, `AutoCAD`, `UI/UX Design`, `Machine Learning`) awarding `Verified` badges at `≥ 4/5`, plus transparent `Skill Contribution Score` and milestone badges.
  - `app/admin.py` — `@admin_required` moderation console with user/skill/report management and 3 interactive Plotly charts.
- **`ml/`** — Isolated Machine Learning & Graph Engine:
  - `ml/normalizer.py` — Punctuation cleanup and synonym normalization (`"Embedded-C"` → `"embedded c"`, `"python3"`/`"py"` → `"python"`, `"ReactJS"` → `"react"`, `"solid works"` → `"solidworks"`, `"staad.pro"` → `"staad pro"`, `"ml"` → `"machine learning"`).
  - `ml/matcher.py` — Bidirectional `TfidfVectorizer` + `cosine_similarity`, **Harmonic Mean** reciprocity penalty (so one-sided matches score low), proficiency fit, Jaccard availability overlap, department diversity bonus, Verified-only filtering, and plain-English `"Why Matched"` explanations.
  - `ml/baseline.py` — Simple skill-overlap count baseline matcher for offline benchmarking.
  - `ml/evaluate.py` — Computes `Precision@K`, `Recall@K`, and `NDCG@K` on labeled synthetic benchmark profiles, runs single-factor ablations (no reciprocity, no availability weight, no proficiency fit), and exports an interactive Plotly grouped bar chart (`static/eval_chart.html`).
  - `ml/network.py` — Department-colored NetworkX + Plotly skill connection network and bounded `nx.simple_cycles` 3-way barter cycle detection (`A → B → C → A`).
- **`templates/` & `static/`** — Responsive SaaS UI (`#F8FAFC` neutral canvas, `#3730A3` indigo, `#0D9488` teal, `Poppins` headings + `Inter` body text).
- **`tests/`** — Comprehensive `pytest` suite covering all 8 stages (`test_models.py`, `test_auth_profile.py`, `test_matcher.py`, `test_evaluation.py`, `test_marketplace.py`, `test_verification.py`, `test_network.py`, `test_admin.py`).

---

## Scientific Integrity Notice (ML Evaluation)

> Offline `Precision@K`, `Recall@K`, and `NDCG@K` numbers produced by `ml/evaluate.py` come from **synthetic benchmark profiles** and are **indicative only** for comparing ranking designs and ablation variants. Compatibility percentages represent multi-factor ranking scores—never model accuracy.

---

## Demo Accounts (Seeded with `seed.py`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@gmail.com` | `Admin@123` |
| **Students (60 seeded)** | `<first>.<last><1-60>@gmail.com` | `Student@123` |

Example student login: `aarav.sharma1@gmail.com` / `Student@123`

---

## Setup, Run, Evaluation & Test Commands

```bash
# 1. Create and activate a Python virtual environment
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# 2. Install all free open-source dependencies
pip install -r requirements.txt

# 3. Seed SQLite with 60 deterministic student profiles + 1 admin
python seed.py

# 4. Run the offline ML evaluation & ablation study (generates static/eval_chart.html)
python ml/evaluate.py

# 5. Run the complete 8-stage pytest suite
pytest -v

# 6. Start the Flask web application (visit http://127.0.0.1:5000)
python run.py
```
