"""Stage 7 pytest suite verifying NetworkX skill graph construction and 3-way cycle detection."""

from ml.matcher import SkillItem, StudentProfile
from ml.network import build_skill_network, detect_three_way_cycles


def test_detect_three_way_barter_cycle_when_no_direct_swap_exists():
    """Verify A -> B -> C -> A cycle detection when 1-to-1 swaps do not exist."""
    student_a = StudentProfile(
        user_id=1,
        full_name="Alice CSE",
        department="CSE",
        offers=[SkillItem("python3", "Advanced", is_verified=True)],
        wants=[SkillItem("SolidWorks")],
    )
    student_b = StudentProfile(
        user_id=2,
        full_name="Bhavya ECE",
        department="ECE",
        offers=[SkillItem("Embedded-C", "Advanced", is_verified=True)],
        wants=[SkillItem("py")],
    )
    student_c = StudentProfile(
        user_id=3,
        full_name="Chirag Mech",
        department="Mechanical",
        offers=[SkillItem("solid works", "Advanced", is_verified=True)],
        wants=[SkillItem("embedded c")],
    )

    cycles = detect_three_way_cycles([student_a, student_b, student_c])
    assert len(cycles) == 1
    cycle = cycles[0]
    assert {s.user_id for s in cycle.students} == {1, 2, 3}
    assert "Alice CSE" in cycle.summary
    assert "Bhavya ECE" in cycle.summary
    assert "Chirag Mech" in cycle.summary


def test_detect_three_way_cycles_respects_verified_only():
    """verified_only=True must skip cycles relying on unverified offered skills."""
    student_a = StudentProfile(
        user_id=1,
        full_name="A",
        department="CSE",
        offers=[SkillItem("Python", "Advanced", is_verified=True)],
        wants=[SkillItem("SolidWorks")],
    )
    student_b = StudentProfile(
        user_id=2,
        full_name="B",
        department="ECE",
        offers=[SkillItem("Embedded-C", "Advanced", is_verified=False)],
        wants=[SkillItem("Python")],
    )
    student_c = StudentProfile(
        user_id=3,
        full_name="C",
        department="Mechanical",
        offers=[SkillItem("SolidWorks", "Advanced", is_verified=True)],
        wants=[SkillItem("Embedded-C")],
    )

    assert len(detect_three_way_cycles([student_a, student_b, student_c], verified_only=False)) == 1
    assert len(detect_three_way_cycles([student_a, student_b, student_c], verified_only=True)) == 0


def test_build_skill_network_filters_by_department():
    """Verify NetworkX + Plotly graph builds nodes/edges and respects department filters."""
    p1 = StudentProfile(
        user_id=1,
        full_name="CSE One",
        department="CSE",
        availability=["Saturday Mornings"],
        offers=[SkillItem("Python", "Advanced")],
        wants=[SkillItem("ReactJS")],
    )
    p2 = StudentProfile(
        user_id=2,
        full_name="CSE Two",
        department="CSE",
        availability=["Saturday Mornings"],
        offers=[SkillItem("react.js", "Advanced")],
        wants=[SkillItem("py")],
    )
    p3 = StudentProfile(
        user_id=3,
        full_name="Civil Three",
        department="Civil",
        availability=["Sunday Mornings"],
        offers=[SkillItem("AutoCAD", "Advanced")],
        wants=[SkillItem("STAAD Pro")],
    )

    full_net = build_skill_network([p1, p2, p3], min_score=0.3)
    assert full_net["node_count"] == 3
    assert full_net["edge_count"] == 1
    assert "plotly" in full_net["chart_div"].lower()

    cse_net = build_skill_network([p1, p2, p3], department_filter="CSE", min_score=0.3)
    assert cse_net["node_count"] == 2
    assert cse_net["edge_count"] == 1
