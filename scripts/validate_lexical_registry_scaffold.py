#!/usr/bin/env python3
"""Validate the lexical registry scaffold without importing lexical data."""
from __future__ import annotations
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "data/candidates/lexical-registry-schema-2026-12-24.json"
TEMPLATE = ROOT / "data/candidates/lexical-registry-template-2026-12-24.csv"
REPORT = ROOT / "data/reports/registry-47-status-2026-12-24.md"

def main() -> None:
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    assert schema["$schema"].endswith("2020-12/schema")
    assert schema["properties"]["schema_version"]["const"] == "1.0.0"
    entry = schema["properties"]["entries"]["items"]
    required = set(entry["required"])
    expected = {
        "candidate_id", "form", "part_of_speech", "variety", "meaning_fr",
        "meaning_en", "meaning_status", "validation_status", "rights_status",
        "production_eligible", "evidence"
    }
    assert expected <= required, f"Missing required fields: {expected - required}"
    assert entry["properties"]["production_eligible"]["const"] is False
    assert "noncommercial_only" in entry["properties"]["rights_status"]["enum"]
    assert "written_commercial_permission" in entry["properties"]["rights_status"]["enum"]
    assert "speaker_validated" in entry["properties"]["meaning_status"]["enum"]
    assert "independently_corroborated" in entry["properties"]["meaning_status"]["enum"]

    with TEMPLATE.open(encoding="utf-8", newline="") as fh:
        rows = list(csv.reader(fh, delimiter=";"))
    assert len(rows) == 1, "Template must remain empty until candidate rights are cleared"
    assert "production_eligible" in rows[0]
    assert "rights_status" in rows[0]
    assert len(rows[0]) == len(set(rows[0])), "Duplicate CSV columns"

    report = REPORT.read_text(encoding="utf-8")
    assert "CC BY-NC-SA 4.0" in report
    assert "Aucune entrée du lexique actif n'a été modifiée." in report
    assert "Aucun de ces candidats n'est déclaré admissible" in report
    print("OK: schema, rights gate, empty template and quarantine report validated.")

if __name__ == "__main__":
    main()
