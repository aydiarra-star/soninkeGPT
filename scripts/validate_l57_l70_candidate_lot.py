#!/usr/bin/env python3
"""Validate the L57-L70 candidate intake without promoting it to production."""
from __future__ import annotations

import csv
import sys
import unicodedata
from collections import Counter
from pathlib import Path

CANDIDATES = Path("data/candidates/lot-l57-l70-2026-12-19.csv")
LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
REPORT = Path("data/source/reports/audit-initial-lot-l57-l70-2026-12-19.md")
EXPECTED_ROWS = 138
EXPECTED_SOURCE = "lot_l57_l70_2026-12-19"
EXPECTED_STATUSES = {"a_verifier", "valide_par_referent"}
EXPECTED_COUNTS = {
    "objet": 17,
    "verbe": 50,
    "anatomie": 7,
    "animal": 7,
    "nature": 11,
    "particule": 14,
    "famille": 10,
    "commerce": 4,
    "religion": 4,
    "ecole": 5,
    "vetement_agriculture_temps_emotion": 9,
}

def norm(value: str) -> str:
    return unicodedata.normalize("NFC", value).casefold().strip()

def fail(message: str) -> None:
    print(f"ERREUR: {message}", file=sys.stderr)
    raise SystemExit(1)

def main() -> None:
    for path in (CANDIDATES, LEXICON, REPORT):
        if not path.is_file() or path.stat().st_size == 0:
            fail(f"fichier absent ou vide : {path}")

    with CANDIDATES.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        expected_columns = {
            "candidate_id", "soninke", "francais", "categorie_proposee",
            "source_url", "source_type", "license_status",
            "validation_status", "notes",
        }
        if set(reader.fieldnames or []) != expected_columns:
            fail("colonnes du registre L57-L70 inattendues")
        rows = list(reader)

    if len(rows) != EXPECTED_ROWS:
        fail(f"{EXPECTED_ROWS} lignes attendues, {len(rows)} trouvées")

    ids: set[str] = set()
    counts: Counter[str] = Counter()
    forms: Counter[str] = Counter()
    for row in rows:
        cid = (row.get("candidate_id") or "").strip()
        form = (row.get("soninke") or "").strip()
        gloss = (row.get("francais") or "").strip()
        if not cid.startswith("L57L70-SNK-") or cid in ids:
            fail(f"identifiant invalide ou dupliqué : {cid!r}")
        ids.add(cid)
        if not form or not gloss:
            fail(f"forme ou glose vide : {cid}")
        category = (row.get("categorie_proposee") or "").strip()
        if category not in EXPECTED_COUNTS:
            fail(f"catégorie inconnue : {category!r}")
        counts[category] += 1
        forms[form] += 1
        if (row.get("source_type") or "").strip() != EXPECTED_SOURCE:
            fail(f"provenance inattendue : {cid}")
        if (row.get("validation_status") or "").strip() not in EXPECTED_STATUSES:
            fail(f"statut inattendu : {cid}")
        if not (row.get("license_status") or "").strip():
            fail(f"provenance/statut manquant : {cid}")
        if (row.get("source_url") or "").strip():
            fail(f"URL externe inattendue : {cid}")

    if dict(counts) != EXPECTED_COUNTS:
        fail(f"répartition inattendue : {dict(counts)}")

    expected_repeated = {"texe": 2, "ti": 2, "buusu": 2, "yitte": 2}
    repeated = {form: count for form, count in forms.items() if count > 1}
    if repeated != expected_repeated:
        fail(f"formes répétées inattendues : {repeated}")

    with LEXICON.open(encoding="utf-8-sig", newline="") as stream:
        lex_rows = list(csv.DictReader(stream, delimiter=";"))
    active_forms = {norm(row.get("soninke", "")) for row in lex_rows}
    exact = sum(1 for row in rows if norm(row["soninke"]) in active_forms)
    if exact != 88:
        fail(f"88 recouvrements exacts attendus, {exact} trouvés")

    report = REPORT.read_text(encoding="utf-8")
    if "88 lignes" not in report or "50 lignes" not in report:
        fail("le rapport doit documenter les 88 recouvrements et 50 formes sans correspondance exacte")
    print("OK : 138 lignes contrôlées ; 88 recouvrements exacts ; statuts de validation référent conservés et aucune promotion dans le lexique actif.")

if __name__ == "__main__":
    main()
