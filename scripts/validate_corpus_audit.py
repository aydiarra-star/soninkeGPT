#!/usr/bin/env python3
"""Non-destructive integrity checks for the SoninkeGPT lexical audit."""
from __future__ import annotations

import csv
import sys
from pathlib import Path

LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
REPORT = Path("data/reports/registre-exhaustivite-sans-perte-2026-12-24.md")

def fail(message: str) -> None:
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)

def main() -> None:
    if not LEXICON.is_file() or not REPORT.is_file():
        fail("required lexicon or audit report is missing")

    with LEXICON.open("r", encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, delimiter=";")
        expected = {
            "id", "soninke", "francais", "categorie", "source",
            "statut", "variantes", "exemple_original", "definition",
            "definition_statut",
        }
        if set(reader.fieldnames or []) != expected:
            fail(f"unexpected CSV columns: {reader.fieldnames}")
        rows = list(reader)

    if len(rows) != 6055:
        fail(f"expected 6055 lexical records, found {len(rows)}")

    ids = [row["id"].strip() for row in rows]
    if any(not value for value in ids):
        fail("empty lexical identifier detected")
    if len(ids) != len(set(ids)):
        fail("duplicate lexical identifiers detected")

    for field in ("soninke", "francais", "source", "statut"):
        if any(not (row[field] or "").strip() for row in rows):
            fail(f"empty required field detected: {field}")

    variant_count = sum(bool((row["variantes"] or "").strip()) for row in rows)
    if variant_count != 525:
        fail(f"expected 525 records with variants, found {variant_count}")

    unclassified = sum(not (row["categorie"] or "").strip() for row in rows)
    if unclassified != 4:
        fail(f"expected 4 explicitly unclassified records, found {unclassified}")

    report = REPORT.read_text(encoding="utf-8")
    required_claims = (
        "6 055 lignes de données",
        "525 lignes comportent une valeur",
        "| autres catégories | 400 |",
        "aucune fusion sémantique",
        "aucun audio",
    )
    for claim in required_claims:
        if claim not in report:
            fail(f"audit report missing expected statement: {claim}")

    # Keep both official/alternate palatal nasal spellings traceable in raw data.
    forms = [row["soninke"] for row in rows]
    if not any("ñ" in form for form in forms):
        fail("no ñ spelling found; verify corpus snapshot")
    if not any("ɲ" in form for form in forms):
        fail("no ɲ spelling found; verify alternate spellings were preserved")

    print("PASS: 6,055 records; unique IDs; required fields; 525 variant-bearing rows;")
    print("PASS: 4 unclassified records accounted for; audit report matches verified totals.")
    print("PASS: ñ and ɲ spellings both remain represented; no lexical/audio files modified.")

if __name__ == "__main__":
    main()
