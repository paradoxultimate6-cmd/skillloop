"""TF-IDF + Bidirectional Cosine Similarity Matching Engine for SkillLoop.

Why this architecture:
    - Isolated from Flask/SQLAlchemy so the ML math can be tested and benchmarked
      independently in pytest and explained clearly during a project viva.
    - Uses harmonic mean across (my wants vs. their offers) and (their wants vs. my offers)
      so one-sided matches cannot rank high.
"""

from dataclasses import dataclass, field
from typing import Iterable

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from config import Config
from ml.normalizer import display_skill_label, normalize_skill

PROFICIENCY_SCORE = {
    "Beginner": 0.65,
    "Intermediate": 0.85,
    "Advanced": 1.00,
}


@dataclass
class SkillItem:
    """Lightweight representation of an offered or wanted skill."""

    name: str
    proficiency: str = "Intermediate"
    is_verified: bool = False

    @property
    def normalized(self) -> str:
        return normalize_skill(self.name)


@dataclass
class StudentProfile:
    """Framework-agnostic student profile consumed by the ML matcher."""

    user_id: int
    full_name: str
    department: str
    semester: int = 1
    bio: str = ""
    availability: list[str] = field(default_factory=list)
    offers: list[SkillItem] = field(default_factory=list)
    wants: list[SkillItem] = field(default_factory=list)


@dataclass
class MatchResult:
    """Ranked match output with component-level score breakdown and explanation."""

    candidate: StudentProfile
    final_score: float
    compatibility_pct: float
    reciprocal_skill_score: float
    forward_similarity: float
    backward_similarity: float
    proficiency_fit: float
    availability_overlap: float
    department_diversity: float
    matched_i_learn: list[str]
    matched_i_teach: list[str]
    shared_slots: list[str]
    explanation: str


def user_to_profile(user) -> StudentProfile:
    """Convert a SQLAlchemy User model instance into a plain StudentProfile."""
    offers = [
        SkillItem(
            name=s.skill_name,
            proficiency=s.proficiency,
            is_verified=bool(s.is_verified),
        )
        for s in user.offered_skills
    ]
    wants = [
        SkillItem(
            name=s.skill_name,
            proficiency=s.proficiency,
            is_verified=bool(s.is_verified),
        )
        for s in user.wanted_skills
    ]
    return StudentProfile(
        user_id=user.id,
        full_name=user.full_name,
        department=user.department,
        semester=user.semester,
        bio=user.bio or "",
        availability=user.get_availability(),
        offers=offers,
        wants=wants,
    )


def _skills_to_document(skills: Iterable[SkillItem]) -> str:
    """Join normalized skill tokens into a clean TF-IDF document string."""
    tokens = [s.normalized for s in skills if s.normalized]
    return " , ".join(tokens)


def _pair_cosine_similarity(text_a: str, text_b: str) -> float:
    """Compute TF-IDF cosine similarity between two skill-text documents."""
    if not text_a.strip() or not text_b.strip():
        return 0.0

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), lowercase=True)
    try:
        matrix = vectorizer.fit_transform([text_a, text_b])
    except ValueError:
        return 0.0
    score = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    return max(0.0, min(1.0, score))


def harmonic_mean(score_a: float, score_b: float) -> float:
    """Compute harmonic mean so both exchange directions must be strong."""
    if score_a <= 0.0 or score_b <= 0.0:
        return 0.0
    return (2.0 * score_a * score_b) / (score_a + score_b)


def compute_proficiency_fit(
    target_wants: list[SkillItem], candidate_offers: list[SkillItem]
) -> float:
    """Score how strong the candidate's proficiency is on skills the target wants."""
    if not candidate_offers:
        return 0.0

    want_norms = {w.normalized for w in target_wants if w.normalized}
    matched_scores = [
        PROFICIENCY_SCORE.get(offer.proficiency, 0.75)
        for offer in candidate_offers
        if offer.normalized in want_norms
    ]
    if matched_scores:
        return sum(matched_scores) / len(matched_scores)

    # Partial credit based on candidate's overall teaching readiness if TF-IDF matched softly.
    all_scores = [PROFICIENCY_SCORE.get(offer.proficiency, 0.75) for offer in candidate_offers]
    return (sum(all_scores) / len(all_scores)) * 0.6


def compute_availability_overlap(
    slots_a: list[str], slots_b: list[str]
) -> tuple[float, list[str]]:
    """Return Jaccard availability overlap in [0, 1] and the list of shared slots."""
    set_a = set(slots_a)
    set_b = set(slots_b)
    shared = sorted(set_a & set_b)
    union = set_a | set_b
    if not union:
        return 0.0, []
    return len(shared) / len(union), shared


def build_match_explanation(
    matched_i_teach: list[str],
    matched_i_learn: list[str],
    shared_slots: list[str],
    target_dept: str,
    candidate_dept: str,
) -> str:
    """Generate a beginner-friendly plain-English explanation for why two peers matched."""
    parts: list[str] = []

    if matched_i_teach:
        teach_str = ", ".join(display_skill_label(s) for s in matched_i_teach[:2])
        parts.append(f"You teach {teach_str}, they want {teach_str}.")
    if matched_i_learn:
        learn_str = ", ".join(display_skill_label(s) for s in matched_i_learn[:2])
        parts.append(f"They teach {learn_str}, you want {learn_str}.")

    if not parts:
        parts.append("Related skill topics detected via TF-IDF similarity.")

    if shared_slots:
        parts.append(f"Both free {', '.join(shared_slots[:2])}.")
    else:
        parts.append("Coordinate a custom time slot.")

    if target_dept != candidate_dept:
        parts.append(f"Cross-department exchange ({target_dept} × {candidate_dept}).")

    return " ".join(parts)


def score_candidate(
    target: StudentProfile,
    candidate: StudentProfile,
    weights: dict[str, float] | None = None,
    verified_only: bool = False,
    use_harmonic_mean: bool = True,
) -> MatchResult | None:
    """Compute a full reciprocal compatibility breakdown between target and candidate."""
    if target.user_id == candidate.user_id:
        return None

    active_weights = weights or Config.MATCH_WEIGHTS

    candidate_offers = (
        [o for o in candidate.offers if o.is_verified]
        if verified_only
        else list(candidate.offers)
    )
    target_offers = list(target.offers)

    # If verified_only is requested and the candidate has zero verified offers, exclude them.
    if verified_only and not candidate_offers:
        return None

    target_wants_doc = _skills_to_document(target.wants)
    candidate_offers_doc = _skills_to_document(candidate_offers)
    candidate_wants_doc = _skills_to_document(candidate.wants)
    target_offers_doc = _skills_to_document(target_offers)

    # Bidirectional TF-IDF cosine similarity.
    forward_sim = _pair_cosine_similarity(target_wants_doc, candidate_offers_doc)
    backward_sim = _pair_cosine_similarity(candidate_wants_doc, target_offers_doc)

    if use_harmonic_mean:
        reciprocal_skill = harmonic_mean(forward_sim, backward_sim)
    else:
        reciprocal_skill = 0.5 * (forward_sim + backward_sim)

    proficiency_fit = (
        compute_proficiency_fit(target.wants, candidate_offers)
        if forward_sim > 0
        else 0.0
    )
    availability_overlap, shared_slots = compute_availability_overlap(
        target.availability, candidate.availability
    )
    dept_diversity = 1.0 if target.department != candidate.department else 0.3

    final_score = (
        active_weights.get("reciprocal_skill", 0.55) * reciprocal_skill
        + active_weights.get("proficiency_fit", 0.20) * proficiency_fit
        + active_weights.get("availability_overlap", 0.15) * availability_overlap
        + active_weights.get("department_diversity", 0.10) * dept_diversity
    )
    final_score = max(0.0, min(1.0, final_score))

    target_want_set = {w.normalized for w in target.wants if w.normalized}
    cand_offer_set = {o.normalized for o in candidate_offers if o.normalized}
    cand_want_set = {w.normalized for w in candidate.wants if w.normalized}
    target_offer_set = {o.normalized for o in target_offers if o.normalized}

    matched_i_learn = sorted(target_want_set & cand_offer_set)
    matched_i_teach = sorted(cand_want_set & target_offer_set)

    explanation = build_match_explanation(
        matched_i_teach=matched_i_teach,
        matched_i_learn=matched_i_learn,
        shared_slots=shared_slots,
        target_dept=target.department,
        candidate_dept=candidate.department,
    )

    return MatchResult(
        candidate=candidate,
        final_score=round(final_score, 4),
        compatibility_pct=round(final_score * 100.0, 1),
        reciprocal_skill_score=round(reciprocal_skill, 4),
        forward_similarity=round(forward_sim, 4),
        backward_similarity=round(backward_sim, 4),
        proficiency_fit=round(proficiency_fit, 4),
        availability_overlap=round(availability_overlap, 4),
        department_diversity=round(dept_diversity, 4),
        matched_i_learn=[display_skill_label(s) for s in matched_i_learn],
        matched_i_teach=[display_skill_label(s) for s in matched_i_teach],
        shared_slots=shared_slots,
        explanation=explanation,
    )


def find_matches(
    target: StudentProfile,
    candidates: list[StudentProfile],
    weights: dict[str, float] | None = None,
    top_k: int = Config.TOP_K_MATCHES,
    verified_only: bool = False,
    department_filter: str = "",
    use_harmonic_mean: bool = True,
) -> list[MatchResult]:
    """Rank candidate peers for a target student and return top-K matches."""
    results: list[MatchResult] = []
    for cand in candidates:
        if cand.user_id == target.user_id:
            continue
        if department_filter and cand.department != department_filter:
            continue

        scored = score_candidate(
            target=target,
            candidate=cand,
            weights=weights,
            verified_only=verified_only,
            use_harmonic_mean=use_harmonic_mean,
        )
        if scored is not None and scored.reciprocal_skill_score > 0.0:
            results.append(scored)

    results.sort(
        key=lambda item: (item.final_score, item.reciprocal_skill_score, item.availability_overlap),
        reverse=True,
    )
    return results[:top_k]
