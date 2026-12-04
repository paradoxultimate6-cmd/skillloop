"""Graph & Network Analysis Module for SkillLoop (NetworkX + Plotly).

Implements:
    (a) Interactive Skill Connection Network:
        Undirected NetworkX graph with students color-coded by department and edges
        representing strong reciprocal matches, visualized with Plotly.
    (b) 3-Way Exchange Cycle Detection:
        Directed NetworkX graph (nx.DiGraph) + bounded simple cycle detection
        finding circular barter loops (Student A -> Student B -> Student C -> Student A)
        when direct 1-to-1 swaps are unavailable.
"""

from dataclasses import dataclass

import networkx as nx
import plotly.graph_objects as go

from ml.matcher import StudentProfile, score_candidate
from ml.normalizer import display_skill_label

DEPARTMENT_COLORS = {
    "ECE": "#0D9488",        # Teal
    "CSE": "#3730A3",        # Deep Indigo
    "ISE": "#6366F1",        # Soft Indigo
    "Mechanical": "#D97706", # Amber
    "Civil": "#0284C7",      # Sky Blue
}


@dataclass
class ThreeWayCycle:
    """Represents a circular 3-student barter exchange (A -> B -> C -> A)."""

    students: list[StudentProfile]  # [A, B, C]
    transfers: list[str]            # [skill A teaches B, skill B teaches C, skill C teaches A]
    summary: str


def build_skill_network(
    profiles: list[StudentProfile],
    department_filter: str = "",
    min_score: float = 0.35,
    verified_only: bool = False,
) -> dict:
    """Build an undirected reciprocal match graph and return Plotly HTML + summary stats."""
    filtered_profiles = (
        [p for p in profiles if p.department == department_filter]
        if department_filter
        else list(profiles)
    )

    graph = nx.Graph()
    for p in filtered_profiles:
        graph.add_node(
            p.user_id,
            name=p.full_name,
            department=p.department,
            semester=p.semester,
            offers=", ".join(o.name for o in p.offers[:3]) or "None",
            wants=", ".join(w.name for w in p.wants[:3]) or "None",
        )

    # Connect pairs with strong reciprocal match scores.
    for i in range(len(filtered_profiles)):
        for j in range(i + 1, len(filtered_profiles)):
            p_a = filtered_profiles[i]
            p_b = filtered_profiles[j]
            match = score_candidate(p_a, p_b, verified_only=verified_only)
            if match is not None and match.reciprocal_skill_score > 0 and match.final_score >= min_score:
                graph.add_edge(
                    p_a.user_id,
                    p_b.user_id,
                    weight=match.final_score,
                    pct=match.compatibility_pct,
                )

    if graph.number_of_nodes() == 0:
        return {
            "node_count": 0,
            "edge_count": 0,
            "chart_div": "<p>No students match the selected filter.</p>",
        }

    # Deterministic spring layout so graph positions stay stable across reloads.
    pos = nx.spring_layout(graph, seed=42, k=0.65)

    edge_x: list[float | None] = []
    edge_y: list[float | None] = []
    for u, v in graph.edges():
        x0, y0 = pos[u]
        x1, y1 = pos[v]
        edge_x.extend([x0, x1, None])
        edge_y.extend([y0, y1, None])

    edge_trace = go.Scatter(
        x=edge_x,
        y=edge_y,
        line=dict(width=1.1, color="#CBD5E1"),
        hoverinfo="none",
        mode="lines",
        showlegend=False,
    )

    traces = [edge_trace]
    # Group node traces by department for clean color legend & department filtering clarity.
    departments_present = sorted({graph.nodes[n]["department"] for n in graph.nodes()})
    for dept in departments_present:
        dept_nodes = [n for n in graph.nodes() if graph.nodes[n]["department"] == dept]
        node_x = [pos[n][0] for n in dept_nodes]
        node_y = [pos[n][1] for n in dept_nodes]
        hover_texts = [
            (
                f"<b>{graph.nodes[n]['name']}</b><br>"
                f"Dept: {dept} · Sem {graph.nodes[n]['semester']}<br>"
                f"Teaches: {graph.nodes[n]['offers']}<br>"
                f"Wants: {graph.nodes[n]['wants']}<br>"
                f"Strong Connections: {graph.degree(n)}"
            )
            for n in dept_nodes
        ]
        traces.append(
            go.Scatter(
                x=node_x,
                y=node_y,
                mode="markers",
                name=dept,
                text=hover_texts,
                hoverinfo="text",
                marker=dict(
                    size=[11 + min(graph.degree(n), 8) * 1.8 for n in dept_nodes],
                    color=DEPARTMENT_COLORS.get(dept, "#475569"),
                    line=dict(width=1.5, color="#FFFFFF"),
                ),
            )
        )

    fig = go.Figure(
        data=traces,
        layout=go.Layout(
            title="SkillLoop Peer Connection Network (Color-Coded by Department)",
            showlegend=True,
            hovermode="closest",
            template="plotly_white",
            height=500,
            margin=dict(b=20, l=20, r=20, t=55),
            xaxis=dict(showgrid=False, zeroline=False, showticklabels=False),
            yaxis=dict(showgrid=False, zeroline=False, showticklabels=False),
        ),
    )

    return {
        "node_count": graph.number_of_nodes(),
        "edge_count": graph.number_of_edges(),
        "chart_div": fig.to_html(full_html=False, include_plotlyjs="cdn"),
    }


def detect_three_way_cycles(
    profiles: list[StudentProfile],
    target_user_id: int | None = None,
    verified_only: bool = False,
    max_cycles: int = 10,
) -> list[ThreeWayCycle]:
    """Detect 3-student circular barter loops (A -> B -> C -> A) using nx.DiGraph.

    A directed edge A -> B exists when student A offers a normalized skill that
    student B wants to learn (optionally requiring A's offered skill to be verified).
    """
    digraph = nx.DiGraph()
    profile_map = {p.user_id: p for p in profiles}

    for p in profiles:
        digraph.add_node(p.user_id)

    for teacher in profiles:
        teacher_offers = {
            o.normalized
            for o in teacher.offers
            if o.normalized and (not verified_only or o.is_verified)
        }
        if not teacher_offers:
            continue

        for learner in profiles:
            if teacher.user_id == learner.user_id:
                continue
            learner_wants = {w.normalized for w in learner.wants if w.normalized}
            overlap = sorted(teacher_offers & learner_wants)
            if overlap:
                digraph.add_edge(teacher.user_id, learner.user_id, skill=overlap[0])

    # Use NetworkX bounded simple_cycles (length_bound=3) for fast cycle discovery.
    cycles_found: list[ThreeWayCycle] = []
    seen_triples: set[tuple[int, int, int]] = set()

    for cycle in nx.simple_cycles(digraph, length_bound=3):
        if len(cycle) != 3:
            continue
        if target_user_id is not None and target_user_id not in cycle:
            continue

        # Canonicalize rotation so duplicate permutations are skipped, while preserving direction.
        min_idx = cycle.index(min(cycle))
        ordered_ids = cycle[min_idx:] + cycle[:min_idx]
        triple_key = (ordered_ids[0], ordered_ids[1], ordered_ids[2])
        if triple_key in seen_triples:
            continue
        seen_triples.add(triple_key)

        a_id, b_id, c_id = ordered_ids
        s_a, s_b, s_c = profile_map[a_id], profile_map[b_id], profile_map[c_id]
        skill_ab = display_skill_label(digraph[a_id][b_id]["skill"])
        skill_bc = display_skill_label(digraph[b_id][c_id]["skill"])
        skill_ca = display_skill_label(digraph[c_id][a_id]["skill"])

        summary = (
            f"{s_a.full_name} teaches {skill_ab} → {s_b.full_name}; "
            f"{s_b.full_name} teaches {skill_bc} → {s_c.full_name}; "
            f"{s_c.full_name} teaches {skill_ca} → {s_a.full_name}."
        )
        cycles_found.append(
            ThreeWayCycle(
                students=[s_a, s_b, s_c],
                transfers=[skill_ab, skill_bc, skill_ca],
                summary=summary,
            )
        )
        if len(cycles_found) >= max_cycles:
            break

    return cycles_found
