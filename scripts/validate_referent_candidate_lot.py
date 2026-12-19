#!/usr/bin/env python3
"""Validate the referent-supplied candidate lot without promoting it to production."""
from __future__ import annotations

import csv
import sys
from pathlib import Path

CANDIDATES = Path("data/candidates/lot-referent-2026-12-18.csv")
REPORT = Path("data/source/reports/tri-lot-lexical-2026-12-18.md")
EXPECTED_ROWS = 69
EXPECTED_SOURCE = "lot_referent_2026-12-18"
EXPECTED_STATUS = "a_verifier"
ALLOWED_CATEGORIES = {
    "religion", "verbe", "anatomie", "orientation", "animal", "temps",
    "nature", "objet", "alimentation", "metier", "personne_fonction",
    "expression_anatomique", "famille", "salutations",
}


def fail(message: str) -> None:
    print(f"ERREUR: {message}", file=sys.stderr)
    raise SystemExit(1)


def main() -> None:
    for path in (CANDIDATES, REPORT):
        if not path.is_file() or path.stat().st_size == 0:
            fail(f"fichier absent ou vide : {path}")

    with CANDIDATES.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        expected_columns = {
            "candidate_id", "soninke", "francais", "source_url",
            "categorie_proposee", "source_type", "license_status", "validation_status", "notes",
        }
        if set(reader.fieldnames or []) != expected_columns:
            fail("colonnes du registre candidates inattendues")
        rows = list(reader)

    if len(rows) != EXPECTED_ROWS:
        fail(f"{EXPECTED_ROWS} candidates attendues, {len(rows)} trouvées")

    ids: set[str] = set()
    category_counts: dict[str, int] = {}
    for row in rows:
        candidate_id = (row.get("candidate_id") or "").strip()
        soninke = (row.get("soninke") or "").strip()
        french = (row.get("francais") or "").strip()
        if not candidate_id.startswith("LOT18-SNK-") or candidate_id in ids:
            fail(f"identifiant absent, invalide ou dupliqué : {candidate_id!r}")
        ids.add(candidate_id)
        if not soninke or not french:
            fail(f"forme ou glose vide pour {candidate_id}")
        category = (row.get("categorie_proposee") or "").strip()
        if category not in ALLOWED_CATEGORIES:
            fail(f"catégorie proposée absente ou inconnue pour {candidate_id}: {category!r}")
        category_counts[category] = category_counts.get(category, 0) + 1
        if (row.get("source_type") or "").strip() != EXPECTED_SOURCE:
            fail(f"provenance inattendue pour {candidate_id}")
        if (row.get("validation_status") or "").strip() != EXPECTED_STATUS:
            fail(f"{candidate_id} ne doit pas quitter le statut {EXPECTED_STATUS}")
        if not (row.get("license_status") or "").strip():
            fail(f"statut de provenance/licence absent pour {candidate_id}")
        if (row.get("source_url") or "").strip():
            fail(f"URL externe non autorisée dans le lot référent : {candidate_id}")
    expected_category_counts = {
        "animal": 14, "anatomie": 13, "religion": 11, "verbe": 5,
        "temps": 5, "expression_anatomique": 4, "objet": 4, "nature": 3,
        "orientation": 2, "personne_fonction": 2, "famille": 2,
        "salutations": 2, "metier": 1, "alimentation": 1,
    }
    if category_counts != expected_category_counts:
        fail(f"répartition des catégories inattendue : {category_counts}")

    report = REPORT.read_text(encoding="utf-8")
    if "# Tri et dédoublonnage du lot lexical" not in report:
        fail("titre du rapport de tri absent")
    if "lexique actif" not in report.lower() or "a_verifier" not in report.lower():
        fail("le rapport doit expliciter le statut de revue et la séparation du lexique actif")
    if "ne pas fusionner" not in report.lower() and "sans fusion" not in report.lower():
        fail("le rapport doit expliciter la prudence sur les rapprochements")

    print(f"OK : {len(rows)} candidates contrôlées ; toutes restent a_verifier et hors lexique actif.")


if __name__ == "__main__":
    main()
