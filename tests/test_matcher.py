"""Stage 3 pytest suite verifying skill normalization, harmonic-mean reciprocity, and weighted ML matching."""

from ml.baseline import find_baseline_matches
from ml.matcher import SkillItem, StudentProfile, find_matches, harmonic_mean, score_candidate
from ml.normalizer import normalize_skill, normalize_skill_list


def test_normalizer_handles_messy_variants():
    """Verify punctuation cleanup and synonym mapping across common messy variants."""
    assert normalize_skill("embedded c") == "embedded c"
    assert normalize_skill("Embedded-C") == "embedded c"
    assert normalize_skill("python3") == "python"
    assert normalize_skill("py") == "python"
    assert normalize_skill("ReactJS") == "react"
    assert normalize_skill("react.js") == "react"
    assert normalize_skill("solid works") == "solidworks"
    assert normalize_skill("staad.pro") == "staad pro"
    assert normalize_skill("ML") == "machine learning"
    assert normalize_skill("ui/ux") == "ui ux design"

    deduped = normalize_skill_list(["python3", "py", "Embedded-C", "embedded c"])
    assert deduped == ["python", "embedded c"]


def test_harmonic_mean_penalizes_one_sided_matches():
    """One-sided direction (0.9 vs 0.0) must collapse to 0.0 under harmonic mean."""
    assert harmonic_mean(0.9, 0.0) == 0.0
    assert harmonic_mean(0.0, 0.8) == 0.0
    assert round(harmonic_mean(0.8, 0.8), 4) == 0.8
    assert harmonic_mean(0.9, 0.2) < 0.5 * (0.9 + 0.2)


def test_reciprocal_match_beats_one_sided_match():
    """A genuine two-way swap must rank higher than a one-sided match."""
    me = StudentProfile(
        user_id=1,
        full_name="Meera CSE",
        department="CSE",
        availability=["Saturday Mornings", "Weekday Evenings"],
        offers=[SkillItem("python3", "Advanced", is_verified=True)],
        wants=[SkillItem("Embedded-C")],
    )

    reciprocal_peer = StudentProfile(
        user_id=2,
        full_name="Karthik ECE",
        department="ECE",
        availability=["Saturday Mornings"],
        offers=[SkillItem("embedded c", "Advanced", is_verified=True)],
        wants=[SkillItem("py")],
    )

    one_sided_peer = StudentProfile(
        user_id=3,
        full_name="Rohan ECE",
        department="ECE",
        availability=["Saturday Mornings"],
        offers=[SkillItem("Embedded-C", "Advanced", is_verified=True)],
        wants=[SkillItem("AutoCAD")],
    )

    matches = find_matches(me, [one_sided_peer, reciprocal_peer], top_k=5)
    assert len(matches) == 1
    assert matches[0].candidate.user_id == 2
    assert matches[0].compatibility_pct > 50.0
    assert "Python" in matches[0].explanation
    assert "Embedded C" in matches[0].explanation
    assert "Saturday Mornings" in matches[0].explanation

    # Direct score_candidate check on one-sided peer confirms reciprocal_skill_score == 0
    one_sided_score = score_candidate(me, one_sided_peer)
    assert one_sided_score is not None
    assert one_sided_score.reciprocal_skill_score == 0.0


def test_verified_only_filter_excludes_self_reported_mentors():
    """verified_only=True must exclude candidates whose offered skills are unverified."""
    me = StudentProfile(
        user_id=1,
        full_name="Student One",
        department="CSE",
        availability=["Saturday Mornings"],
        offers=[SkillItem("python3", "Intermediate")],
        wants=[SkillItem("PCB Design")],
    )
    unverified_peer = StudentProfile(
        user_id=2,
        full_name="Unverified Peer",
        department="ECE",
        availability=["Saturday Mornings"],
        offers=[SkillItem("pcb design", "Advanced", is_verified=False)],
        wants=[SkillItem("python")],
    )
    verified_peer = StudentProfile(
        user_id=3,
        full_name="Verified Peer",
        department="ECE",
        availability=["Saturday Mornings"],
        offers=[SkillItem("pcb design", "Intermediate", is_verified=True)],
        wants=[SkillItem("python")],
    )

    all_matches = find_matches(me, [unverified_peer, verified_peer], verified_only=False)
    assert len(all_matches) == 2

    verified_matches = find_matches(me, [unverified_peer, verified_peer], verified_only=True)
    assert len(verified_matches) == 1
    assert verified_matches[0].candidate.user_id == 3


def test_baseline_matcher_returns_overlap_candidates():
    """Verify baseline overlap matcher works for Stage 4 comparison."""
    me = StudentProfile(
        user_id=1,
        full_name="Target",
        department="CSE",
        offers=[SkillItem("python")],
        wants=[SkillItem("solid works")],
    )
    peer = StudentProfile(
        user_id=2,
        full_name="Peer",
        department="Mechanical",
        offers=[SkillItem("SolidWorks")],
        wants=[SkillItem("py")],
    )
    results = find_baseline_matches(me, [peer], top_k=5)
    assert len(results) == 1
    assert results[0].candidate.user_id == 2
