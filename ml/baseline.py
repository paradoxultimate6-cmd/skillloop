"""Simple Skill-Overlap Count Baseline Matcher for Stage 4 comparison.

This baseline ignores TF-IDF term weighting, harmonic-mean reciprocity penalties,
proficiency levels, and availability overlap—counting only total bidirectional
normalized skill overlap. Comparing against this baseline demonstrates why our
TF-IDF reciprocal model ranks higher-quality matches first.
"""

from ml.matcher import MatchResult, StudentProfile, build_match_explanation


def find_baseline_matches(
    target: StudentProfile,
    candidates: list[StudentProfile],
    top_k: int = 10,
    verified_only: bool = False,
) -> list[MatchResult]:
    """Rank candidates solely by raw count of overlapping normalized skills."""
    target_wants = {w.normalized for w in target.wants if w.normalized}
    target_offers = {o.normalized for o in target.offers if o.normalized}

    ranked: list[tuple[int, MatchResult]] = []
    for cand in candidates:
        if cand.user_id == target.user_id:
            continue

        cand_offers_list = (
            [o for o in cand.offers if o.is_verified] if verified_only else cand.offers
        )
        if verified_only and not cand_offers_list:
            continue

        cand_offers = {o.normalized for o in cand_offers_list if o.normalized}
        cand_wants = {w.normalized for w in cand.wants if w.normalized}

        learn_overlap = sorted(target_wants & cand_offers)
        teach_overlap = sorted(cand_wants & target_offers)
        total_overlap = len(learn_overlap) + len(teach_overlap)

        if total_overlap == 0:
            continue

        # Normalize overlap count onto a rough [0, 1] scale for display consistency.
        denom = max(len(target_wants) + len(target_offers), 1)
        simple_score = min(1.0, total_overlap / denom)

        result = MatchResult(
            candidate=cand,
            final_score=round(simple_score, 4),
            compatibility_pct=round(simple_score * 100.0, 1),
            reciprocal_skill_score=round(simple_score, 4),
            forward_similarity=float(len(learn_overlap)),
            backward_similarity=float(len(teach_overlap)),
            proficiency_fit=0.0,
            availability_overlap=0.0,
            department_diversity=0.0,
            matched_i_learn=learn_overlap,
            matched_i_teach=teach_overlap,
            shared_slots=sorted(set(target.availability) & set(cand.availability)),
            explanation=build_match_explanation(
                matched_i_teach=teach_overlap,
                matched_i_learn=learn_overlap,
                shared_slots=[],
                target_dept=target.department,
                candidate_dept=cand.department,
            ),
        )
        ranked.append((total_overlap, result))

    ranked.sort(key=lambda item: (item[0], item[1].final_score), reverse=True)
    return [item[1] for item in ranked[:top_k]]
