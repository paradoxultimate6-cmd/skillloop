"""Skill text cleanup and synonym normalization for SkillLoop's ML pipeline.

Handles messy student inputs such as:
    - "embedded c", "Embedded-C" -> "embedded c"
    - "python3", "py" -> "python"
    - "ReactJS", "react.js" -> "react"
    - "solid works", "SolidWorks" -> "solidworks"
    - "staad.pro", "STAAD Pro" -> "staad pro"
    - "ml" -> "machine learning"
"""

import re

# Synonym dictionary mapping messy abbreviations and variants to canonical skill names.
SKILL_SYNONYMS: dict[str, str] = {
    "py": "python",
    "python3": "python",
    "python 3": "python",
    "python programming": "python",
    "embedded c": "embedded c",
    "embedded-c": "embedded c",
    "embeddedc": "embedded c",
    "c embedded": "embedded c",
    "js": "javascript",
    "java script": "javascript",
    "reactjs": "react",
    "react js": "react",
    "react.js": "react",
    "ml": "machine learning",
    "machinelearning": "machine learning",
    "dsa": "data structures and algorithms",
    "data structures": "data structures and algorithms",
    "solid works": "solidworks",
    "solid-works": "solidworks",
    "solidworks": "solidworks",
    "staad pro": "staad pro",
    "staad.pro": "staad pro",
    "staadpro": "staad pro",
    "auto cad": "autocad",
    "auto-cad": "autocad",
    "autocad": "autocad",
    "ui ux": "ui ux design",
    "ui/ux": "ui ux design",
    "ui ux design": "ui ux design",
    "ui/ux design": "ui ux design",
    "verilog": "verilog hdl",
    "verilog hdl": "verilog hdl",
    "pcb": "pcb design",
    "pcb layout": "pcb design",
    "pcb design": "pcb design",
    "flask web dev": "flask",
    "flask web development": "flask",
    "figma prototyping": "figma",
    "sql databases": "sql",
    "git and github": "git github",
    "git github": "git github",
    "arduino prototyping": "arduino",
    "ansys simulation": "ansys",
    "matlab signal processing": "matlab",
    "python data analysis": "python data analysis",
}


def normalize_skill(raw_skill: str) -> str:
    """Clean punctuation/whitespace and map known synonyms to a canonical skill name."""
    if not raw_skill or not isinstance(raw_skill, str):
        return ""

    text = raw_skill.strip().lower()
    # Replace common separators (&, /, -, ., _) with spaces before collapsing whitespace.
    text = text.replace("&", " and ")
    text = re.sub(r"[/._-]+", " ", text)
    text = re.sub(r"[^a-z0-9\s+]", "", text)
    text = " ".join(text.split())

    # Check direct synonym match on cleaned text.
    if text in SKILL_SYNONYMS:
        return SKILL_SYNONYMS[text]

    # Also check compact version without spaces (e.g., "solid works" vs "solidworks").
    compact = text.replace(" ", "")
    if compact in SKILL_SYNONYMS:
        return SKILL_SYNONYMS[compact]

    return text


def normalize_skill_list(skills: list[str]) -> list[str]:
    """Normalize a list of skill strings while preserving unique order."""
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in skills:
        norm = normalize_skill(raw)
        if norm and norm not in seen:
            seen.add(norm)
            cleaned.append(norm)
    return cleaned


def display_skill_label(normalized: str) -> str:
    """Format a normalized canonical skill into clean title text for explanations."""
    special_titles = {
        "pcb design": "PCB Design",
        "ui ux design": "UI/UX Design",
        "verilog hdl": "Verilog HDL",
        "staad pro": "STAAD Pro",
        "autocad": "AutoCAD",
        "solidworks": "SolidWorks",
        "sql": "SQL",
        "iot sensors": "IoT Sensors",
        "revit bim": "Revit BIM",
        "ansys": "ANSYS",
        "matlab": "MATLAB",
    }
    if normalized in special_titles:
        return special_titles[normalized]
    return normalized.title()
