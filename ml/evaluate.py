"""Offline ML Evaluation & Ablation Study for SkillLoop.

Compares:
    1. Baseline (Simple Skill Overlap Count)
    2. Full TF-IDF Reciprocal Model (Harmonic Mean + Proficiency + Availability + Dept Diversity)
    3. Ablation: Without Reciprocity (Arithmetic Mean)
    4. Ablation: Without Availability Weight
    5. Ablation: Without Proficiency Fit

CRITICAL SCIENTIFIC INTEGRITY NOTE:
    All Precision@K, Recall@K, and NDCG@K metrics in this module are computed on
    labeled synthetic benchmark profiles and are indicative only. Compatibility
    scores represent multi-factor ranking quality—never model accuracy.
"""

import math
import os
from typing import Callable

import pandas as pd
import plotly.graph_objects as go

from config import BASE_DIR, Config
from ml.baseline import find_baseline_matches
from ml.matcher import SkillItem, StudentProfile, find_matches

SCIENTIFIC_INTEGRITY_NOTE = (
    "Indicative Synthetic Benchmark Only: Metrics below are computed on labeled "
    "synthetic test profiles to compare ranking behavior and ablations. They are "
    "not real-world production accuracy, and compatibility scores do not represent "
    "classification accuracy."
)


def precision_at_k(recommended_ids: list[int], relevant_ids: set[int], k: int) -> float:
    """Fraction of top-K recommended peers that are truly relevant."""
    if k <= 0:
        return 0.0
    top_k = recommended_ids[:k]
    if not top_k:
        return 0.0
    hits = sum(1 for uid in top_k if uid in relevant_ids)
    return hits / k


def recall_at_k(recommended_ids: list[int], relevant_ids: set[int], k: int) -> float:
    """Fraction of all truly relevant peers captured within the top-K list."""
    if not relevant_ids or k <= 0:
        return 0.0
    top_k = recommended_ids[:k]
    hits = sum(1 for uid in top_k if uid in relevant_ids)
    return hits / len(relevant_ids)


def ndcg_at_k(
    recommended_ids: list[int], graded_relevance: dict[int, float], k: int
) -> float:
    """Normalized Discounted Cumulative Gain at K using graded ground-truth relevance."""
    if k <= 0 or not graded_relevance:
        return 0.0

    dcg = 0.0
    for idx, uid in enumerate(recommended_ids[:k], start=1):
        rel = graded_relevance.get(uid, 0.0)
        if rel > 0:
            dcg += rel / math.log2(idx + 1)

    ideal_rels = sorted(graded_relevance.values(), reverse=True)[:k]
    idcg = sum(rel / math.log2(idx + 1) for idx, rel in enumerate(ideal_rels, start=1))
    if idcg == 0.0:
        return 0.0
    return dcg / idcg


def build_synthetic_benchmark() -> tuple[list[StudentProfile], list[tuple[StudentProfile, dict[int, float]]]]:
    """Create a labeled synthetic benchmark of candidate peers and target query cases.

    Each query tuple contains (target_student, {candidate_id: graded_relevance})
    where relevance 3.0 = ideal cross-dept reciprocal advanced mentor with slot overlap,
    2.0 = good reciprocal match with intermediate fit/partial slot overlap,
    1.0 = weak reciprocal match, and 0.0 = one-sided or mismatched decoy.
    """
    candidates = [
        # Ideal reciprocal ECE partner for CSE Python->Embedded C
        StudentProfile(
            user_id=101,
            full_name="Synthetic ECE Ideal",
            department="ECE",
            availability=["Saturday Mornings", "Weekday Evenings"],
            offers=[SkillItem("Embedded-C", "Advanced", True), SkillItem("PCB Design", "Intermediate")],
            wants=[SkillItem("python3"), SkillItem("Machine Learning")],
        ),
        # Second good reciprocal ECE partner (different slots, intermediate proficiency)
        StudentProfile(
            user_id=102,
            full_name="Synthetic ECE Good",
            department="ECE",
            availability=["Sunday Mornings"],
            offers=[SkillItem("embedded c", "Intermediate"), SkillItem("Verilog HDL", "Intermediate")],
            wants=[SkillItem("py")],
        ),
        # One-sided decoy: offers Embedded-C & PCB Design, wants Civil CAD (zero backward match!)
        StudentProfile(
            user_id=103,
            full_name="Synthetic One-Sided Decoy",
            department="ECE",
            availability=["Saturday Mornings", "Weekday Evenings"],
            offers=[SkillItem("Embedded-C", "Advanced"), SkillItem("PCB Design", "Advanced")],
            wants=[SkillItem("staad.pro"), SkillItem("Revit BIM")],
        ),
        # Same-dept beginner decoy with zero slot overlap
        StudentProfile(
            user_id=104,
            full_name="Synthetic Weak Match",
            department="CSE",
            availability=["Weekday Mornings"],
            offers=[SkillItem("embedded c", "Beginner")],
            wants=[SkillItem("python3")],
        ),
        # Ideal Mechanical partner for ReactJS <-> SolidWorks
        StudentProfile(
            user_id=105,
            full_name="Synthetic Mech Ideal",
            department="Mechanical",
            availability=["Saturday Evenings", "Sunday Mornings"],
            offers=[SkillItem("solid works", "Advanced", True), SkillItem("Auto CAD", "Intermediate")],
            wants=[SkillItem("ReactJS"), SkillItem("js")],
        ),
        # Good Civil partner for AutoCAD <-> Python/React
        StudentProfile(
            user_id=106,
            full_name="Synthetic Civil Good",
            department="Civil",
            availability=["Sunday Mornings"],
            offers=[SkillItem("autocad", "Intermediate"), SkillItem("staad.pro", "Advanced")],
            wants=[SkillItem("react.js")],
        ),
        # One-sided Mech decoy: offers SolidWorks + AutoCAD, wants Verilog (no software overlap)
        StudentProfile(
            user_id=107,
            full_name="Synthetic Mech One-Sided",
            department="Mechanical",
            availability=["Saturday Evenings", "Sunday Mornings"],
            offers=[SkillItem("SolidWorks", "Advanced"), SkillItem("AutoCAD", "Advanced")],
            wants=[SkillItem("Verilog HDL")],
        ),
        # Ideal ISE partner for UI/UX <-> Machine Learning
        StudentProfile(
            user_id=108,
            full_name="Synthetic ISE Ideal",
            department="ISE",
            availability=["Weekday Evenings", "Saturday Mornings"],
            offers=[SkillItem("ui/ux", "Advanced", True), SkillItem("Figma Prototyping", "Advanced")],
            wants=[SkillItem("ml"), SkillItem("dsa")],
        ),
        # Weak ISE partner (Beginner, no shared evening slot)
        StudentProfile(
            user_id=109,
            full_name="Synthetic ISE Weak",
            department="ISE",
            availability=["Weekday Mornings"],
            offers=[SkillItem("UI UX Design", "Beginner")],
            wants=[SkillItem("Machine Learning")],
        ),
        # One-sided ISE decoy (wants ML + DSA, offers nothing target wants)
        StudentProfile(
            user_id=110,
            full_name="Synthetic ISE Decoy",
            department="ISE",
            availability=["Weekday Evenings"],
            offers=[SkillItem("SQL Databases", "Advanced")],
            wants=[SkillItem("ml"), SkillItem("dsa"), SkillItem("python3")],
        ),
    ]

    queries = [
        (
            StudentProfile(
                user_id=1,
                full_name="Query CSE Hardware Learner",
                department="CSE",
                availability=["Saturday Mornings", "Weekday Evenings"],
                offers=[SkillItem("python3", "Advanced", True), SkillItem("ml", "Intermediate")],
                wants=[SkillItem("Embedded-C"), SkillItem("PCB Design")],
            ),
            {101: 3.0, 102: 2.0, 104: 1.0},
        ),
        (
            StudentProfile(
                user_id=2,
                full_name="Query ISE Frontend Learner",
                department="CSE",
                availability=["Saturday Evenings", "Sunday Mornings"],
                offers=[SkillItem("ReactJS", "Advanced", True), SkillItem("js", "Intermediate")],
                wants=[SkillItem("SolidWorks"), SkillItem("Auto CAD")],
            ),
            {105: 3.0, 106: 2.0},
        ),
        (
            StudentProfile(
                user_id=3,
                full_name="Query CSE Design Learner",
                department="CSE",
                availability=["Weekday Evenings", "Saturday Mornings"],
                offers=[SkillItem("Machine Learning", "Advanced", True), SkillItem("dsa", "Intermediate")],
                wants=[SkillItem("UI UX Design"), SkillItem("Figma Prototyping")],
            ),
            {108: 3.0, 109: 1.0},
        ),
    ]
    return candidates, queries


def _evaluate_strategy(
    name: str,
    candidates: list[StudentProfile],
    queries: list[tuple[StudentProfile, dict[int, float]]],
    ranker_fn: Callable[[StudentProfile, list[StudentProfile]], list[int]],
    k: int = 3,
) -> dict[str, float | str]:
    """Compute mean Precision@K, Recall@K, and NDCG@K across all benchmark queries."""
    precisions: list[float] = []
    recalls: list[float] = []
    ndcgs: list[float] = []

    for query_profile, graded_rel in queries:
        ranked_ids = ranker_fn(query_profile, candidates)
        relevant_ids = {uid for uid, rel in graded_rel.items() if rel >= 2.0}
        precisions.append(precision_at_k(ranked_ids, relevant_ids, k))
        recalls.append(recall_at_k(ranked_ids, relevant_ids, k))
        ndcgs.append(ndcg_at_k(ranked_ids, graded_rel, k))

    return {
        "model": name,
        "precision_at_k": round(sum(precisions) / len(precisions), 4),
        "recall_at_k": round(sum(recalls) / len(recalls), 4),
        "ndcg_at_k": round(sum(ndcgs) / len(ndcgs), 4),
    }


def run_evaluation_and_ablation(
    k: int = 3, save_chart: bool = True
) -> dict[str, object]:
    """Run baseline vs. TF-IDF reciprocal evaluation + 3 ablation experiments."""
    candidates, queries = build_synthetic_benchmark()

    strategies: list[tuple[str, Callable[[StudentProfile, list[StudentProfile]], list[int]]]] = [
        (
            "Baseline (Overlap Count)",
            lambda q, cands: [r.candidate.user_id for r in find_baseline_matches(q, cands, top_k=10)],
        ),
        (
            "Full TF-IDF Reciprocal",
            lambda q, cands: [r.candidate.user_id for r in find_matches(q, cands, top_k=10)],
        ),
        (
            "Ablation: No Reciprocity (Arithmetic Mean)",
            lambda q, cands: [
                r.candidate.user_id
                for r in find_matches(q, cands, top_k=10, use_harmonic_mean=False)
            ],
        ),
        (
            "Ablation: No Availability Weight",
            lambda q, cands: [
                r.candidate.user_id
                for r in find_matches(
                    q,
                    cands,
                    top_k=10,
                    weights={
                        "reciprocal_skill": Config.MATCH_WEIGHTS["reciprocal_skill"],
                        "proficiency_fit": Config.MATCH_WEIGHTS["proficiency_fit"],
                        "availability_overlap": 0.0,
                        "department_diversity": Config.MATCH_WEIGHTS["department_diversity"],
                    },
                )
            ],
        ),
        (
            "Ablation: No Proficiency Fit",
            lambda q, cands: [
                r.candidate.user_id
                for r in find_matches(
                    q,
                    cands,
                    top_k=10,
                    weights={
                        "reciprocal_skill": Config.MATCH_WEIGHTS["reciprocal_skill"],
                        "proficiency_fit": 0.0,
                        "availability_overlap": Config.MATCH_WEIGHTS["availability_overlap"],
                        "department_diversity": Config.MATCH_WEIGHTS["department_diversity"],
                    },
                )
            ],
        ),
    ]

    rows = [_evaluate_strategy(label, candidates, queries, fn, k=k) for label, fn in strategies]
    df = pd.DataFrame(rows)

    fig = go.Figure(
        data=[
            go.Bar(
                name=f"Precision@{k}",
                x=df["model"],
                y=df["precision_at_k"],
                marker_color="#3730A3",
            ),
            go.Bar(
                name=f"Recall@{k}",
                x=df["model"],
                y=df["recall_at_k"],
                marker_color="#0D9488",
            ),
            go.Bar(
                name=f"NDCG@{k}",
                x=df["model"],
                y=df["ndcg_at_k"],
                marker_color="#6366F1",
            ),
        ]
    )
    fig.update_layout(
        title=(
            f"Offline Ranking Evaluation & Ablation Study (K={k})<br>"
            "<sup>Indicative results on synthetic benchmark profiles — not production accuracy</sup>"
        ),
        barmode="group",
        yaxis=dict(title="Score (0.0 to 1.0)", range=[0, 1.08]),
        xaxis=dict(title="Model / Ablation Variant"),
        template="plotly_white",
        height=440,
        margin=dict(l=40, r=24, t=80, b=90),
    )

    chart_path = os.path.join(BASE_DIR, "static", "eval_chart.html")
    if save_chart:
        os.makedirs(os.path.dirname(chart_path), exist_ok=True)
        fig.write_html(chart_path, full_html=True, include_plotlyjs="cdn")

    chart_div = fig.to_html(full_html=False, include_plotlyjs="cdn")

    return {
        "k": k,
        "rows": rows,
        "dataframe": df,
        "chart_path": chart_path,
        "chart_div": chart_div,
        "disclaimer": SCIENTIFIC_INTEGRITY_NOTE,
    }


if __name__ == "__main__":
    summary = run_evaluation_and_ablation(k=3, save_chart=True)
    print("\n=== SkillLoop Offline ML Evaluation & Ablation Study (K=3) ===")
    print(f"NOTE: {summary['disclaimer']}\n")
    print(summary["dataframe"].to_string(index=False))
    print(f"\nInteractive Plotly chart saved to: {summary['chart_path']}")
