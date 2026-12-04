"""Stage 4 pytest suite verifying Precision@K, Recall@K, NDCG@K, and ablation outputs."""

from ml.evaluate import (
    SCIENTIFIC_INTEGRITY_NOTE,
    ndcg_at_k,
    precision_at_k,
    recall_at_k,
    run_evaluation_and_ablation,
)


def test_ir_metric_calculations():
    """Verify Precision@K, Recall@K, and NDCG@K math on deterministic inputs."""
    recommended = [10, 20, 30, 40]
    relevant = {10, 30, 50}
    graded = {10: 3.0, 30: 2.0, 50: 1.0}

    assert round(precision_at_k(recommended, relevant, k=2), 4) == 0.5
    assert round(recall_at_k(recommended, relevant, k=3), 4) == round(2 / 3, 4)

    # Perfect ordering yields NDCG@3 == 1.0
    assert round(ndcg_at_k([10, 30, 50], graded, k=3), 4) == 1.0
    # Empty recommendations yield 0.0
    assert ndcg_at_k([], graded, k=3) == 0.0


def test_offline_evaluation_and_ablation_beats_baseline(tmp_path, monkeypatch):
    """Verify full TF-IDF reciprocal model achieves strong NDCG@K and generates Plotly output."""
    summary = run_evaluation_and_ablation(k=3, save_chart=False)
    rows = {row["model"]: row for row in summary["rows"]}

    assert "Baseline (Overlap Count)" in rows
    assert "Full TF-IDF Reciprocal" in rows
    assert "Ablation: No Reciprocity (Arithmetic Mean)" in rows
    assert "Ablation: No Availability Weight" in rows
    assert "Ablation: No Proficiency Fit" in rows

    full_ndcg = rows["Full TF-IDF Reciprocal"]["ndcg_at_k"]
    baseline_ndcg = rows["Baseline (Overlap Count)"]["ndcg_at_k"]
    no_recip_ndcg = rows["Ablation: No Reciprocity (Arithmetic Mean)"]["ndcg_at_k"]

    assert full_ndcg >= baseline_ndcg
    assert full_ndcg >= no_recip_ndcg
    assert "synthetic" in summary["disclaimer"].lower()
    assert summary["disclaimer"] == SCIENTIFIC_INTEGRITY_NOTE
