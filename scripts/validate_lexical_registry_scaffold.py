#!/usr/bin/env python3
"""Validate the lexical registry scaffold and blank elicitation kit."""
from __future__ import annotations
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "data/candidates/lexical-registry-schema-2026-12-24.json"
TEMPLATE = ROOT / "data/candidates/lexical-registry-template-2026-12-24.csv"
REPORT = ROOT / "data/reports/registry-47-status-2026-12-24.md"
INTAKE = ROOT / "data/candidates/elicitation-intake-template-2026-12-24.csv"
TRACKING = ROOT / "data/candidates/elicitation-tracking-47-2026-12-24.md"
AUDIT = ROOT / "data/reports/lexical-source-rights-audit-2026-12-24.md"

def read_csv(path: Path) -> list[list[str]]:
    with path.open(encoding="utf-8", newline="") as fh:
        return list(csv.reader(fh, delimiter=";"))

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

    registry_rows = read_csv(TEMPLATE)
    assert len(registry_rows) == 1, "Production registry template must remain empty"
    assert "production_eligible" in registry_rows[0] and "rights_status" in registry_rows[0]
    assert len(registry_rows[0]) == len(set(registry_rows[0])), "Duplicate registry columns"

    intake_rows = read_csv(INTAKE)
    assert len(intake_rows) == 1, "Elicitation intake template must remain blank"
    intake_header = intake_rows[0]
    assert len(intake_header) == len(set(intake_header)), "Duplicate intake columns"
    for field in ("candidate_id", "speaker_code", "free_definition_snk",
                  "free_definition_fr", "spontaneous_example_snk",
                  "consent_audio", "consent_publication", "consent_commercial",
                  "independent_reviewer_code", "rights_status"):
        assert field in intake_header, f"Missing intake field: {field}"

    tracking = TRACKING.read_text(encoding="utf-8")
    ids = [line[len("- [ ] "):].split(" —", 1)[0] for line in tracking.splitlines() if line.startswith("- [ ] ")]
    expected_ids = [f"N-{i:02d}" for i in range(1, 19)] + [f"V-{i:02d}" for i in range(1, 30)]
    assert ids == expected_ids, f"Tracking IDs mismatch: got {len(ids)}, expected 47"

    report = REPORT.read_text(encoding="utf-8")
    assert "CC BY-NC-SA 4.0" in report
    assert "Aucune entrée du lexique actif n'a été modifiée." in report
    assert "Aucun de ces candidats n'est déclaré admissible" in report
    audit = AUDIT.read_text(encoding="utf-8")
    for marker in ("CC BY-NC-SA 4.0", "aucune licence de réutilisation commerciale", "Aucune entrée lexicale importée", "ASJP", "Asawan"):
        assert marker.casefold() in audit.casefold(), f"Missing rights audit marker: {marker}"
    print("OK: schema, rights gate, blank templates, 47 tracking IDs, quarantine report and source-rights audit validated.")

if __name__ == "__main__":
    main()
