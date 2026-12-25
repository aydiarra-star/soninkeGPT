#!/usr/bin/env python3
"""Block lexical changes unless their English meaning is explicitly reviewed.

The gate compares the active lexicon against a base git ref. Existing legacy
rows are not retroactively blocked. New rows and edits to Soninke, French,
variants or English require a matching review record in
data/translation/english-review-status.json.
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import hashlib
from datetime import date
import subprocess
import sys
from pathlib import Path
from typing import Iterable

LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
STATUS_FILE = Path("data/translation/english-review-status.json")
LEXICAL_FIELDS = ("soninke", "francais", "variantes", "english")
VALIDATED_SOURCE_FILES = (
    "data/source/lexique-l-y-valide-par-referent-2026-10-25.csv",
    "data/source/liste-lexicale-validee-2026-10-25.csv",
    "data/source/lexique-homonymes-valides-2026-10-25.csv",
    "data/source/pronoms-personnels-valides-2026-10-25.csv",
    "data/source/variantes-regionales-validees-2026-12-19.csv",
    "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json",
)


def read_rows(text: str) -> list[dict[str, str]]:
    return list(csv.DictReader(io.StringIO(text), delimiter=";"))


def index_rows(rows: Iterable[dict[str, str]], label: str) -> dict[str, dict[str, str]]:
    indexed: dict[str, dict[str, str]] = {}
    for row in rows:
        record_id = (row.get("id") or "").strip()
        if not record_id:
            if any((value or "").strip() for value in row.values()):
                raise ValueError(f"{label}: non-empty lexicon row without id")
            continue
        if record_id in indexed:
            raise ValueError(f"{label}: duplicate lexicon id {record_id}")
        indexed[record_id] = row
    return indexed


def changed_lexical_ids(base_rows: Iterable[dict[str, str]],
                        current_rows: Iterable[dict[str, str]]) -> list[str]:
    base = index_rows(base_rows, "base")
    current = index_rows(current_rows, "current")
    changed = []
    for record_id, row in current.items():
        previous = base.get(record_id)
        if previous is None or any(
            (previous.get(field) or "").strip() != (row.get(field) or "").strip()
            for field in LEXICAL_FIELDS
        ):
            changed.append(record_id)
    return sorted(changed)


def validate_changes(base_rows: Iterable[dict[str, str]],
                     current_rows: Iterable[dict[str, str]],
                     status_document: dict) -> list[str]:
    base = index_rows(base_rows, "base")
    current = index_rows(current_rows, "current")
    removed = sorted(set(base) - set(current))
    changed = changed_lexical_ids(base.values(), current.values())
    entries = status_document.get("entries", {})
    if not isinstance(entries, dict):
        raise ValueError("status registry must contain an object named entries")
    errors: list[str] = [
        f"{record_id}: suppression du lexique actif interdite par défaut; conserver l'entrée ou documenter une procédure de retrait distincte."
        for record_id in removed
    ]

    for record_id in changed:
        row = current[record_id]
        english = (row.get("english") or "").strip()
        if not english:
            errors.append(f"{record_id}: colonne english vide — ajouter une traduction anglaise ou placer l'entrée en attente hors lexique actif.")
            continue

        approval = entries.get(record_id)
        if not isinstance(approval, dict):
            errors.append(f"{record_id}: aucune fiche de vérification anglaise.")
            continue
        if approval.get("status") != "verified":
            errors.append(f"{record_id}: statut anglais « {approval.get('status', 'absent')} » — seul « verified » autorise l'intégration.")
            continue

        expected = {
            "soninke": (row.get("soninke") or "").strip(),
            "french": (row.get("francais") or "").strip(),
            "variants": (row.get("variantes") or "").strip(),
            "english": english,
        }
        stale = [field for field, value in expected.items()
                 if (approval.get(field) or "").strip() != value]
        if stale:
            errors.append(f"{record_id}: fiche de vérification obsolète ou non concordante ({', '.join(stale)}).")
            continue
        if not (approval.get("reviewer") or "").strip():
            errors.append(f"{record_id}: reviewer manquant.")
        reviewed_at = (approval.get("reviewed_at") or "").strip()
        if not reviewed_at:
            errors.append(f"{record_id}: reviewed_at manquant.")
        else:
            try:
                date.fromisoformat(reviewed_at)
            except ValueError:
                errors.append(f"{record_id}: reviewed_at doit être une date ISO AAAA-MM-JJ.")
        if approval.get("review_method") != "human":
            errors.append(f"{record_id}: review_method doit être « human » — une traduction automatique seule ne vaut pas validation.")

    return errors



def _source_records(text: str, path: str) -> dict[str, dict[str, str]]:
    """Read only explicitly owner/referent-validated lexical source files."""
    if path.endswith(".csv"):
        rows = list(csv.DictReader(io.StringIO(text), delimiter=";"))
        records = {}
        for row in rows:
            if not (row.get("soninke") or "").strip():
                continue
            key = (row.get("id") or "").strip()
            if not key:
                raise ValueError(f"{path}: validated lexical row without stable id")
            if key in records:
                raise ValueError(f"{path}: duplicate source id {key}")
            records[key] = {
                "soninke": (row.get("soninke") or "").strip(),
                "french": (row.get("francais") or row.get("french") or "").strip(),
                "variants": (row.get("variantes") or row.get("variants") or "").strip(),
                "english": (row.get("english") or "").strip(),
            }
        return records

    document = json.loads(text)
    records: dict[str, dict[str, str]] = {}
    duplicate_counts: dict[str, int] = {}

    def walk(value):
        if isinstance(value, dict):
            soninke = (value.get("soninke") or "").strip() if isinstance(value.get("soninke"), str) else ""
            french = (value.get("french") or value.get("francais") or "").strip()
            if soninke:
                explanation = (value.get("explanation") or value.get("continuation")
                               or value.get("paradigm") or value.get("note") or "").strip()
                identity = "\\0".join((soninke, french, explanation))
                digest = hashlib.sha256(identity.encode("utf-8")).hexdigest()
                occurrence = duplicate_counts.get(digest, 0) + 1
                duplicate_counts[digest] = occurrence
                key = f"{digest}:{occurrence}"
                records[key] = {
                    "soninke": soninke,
                    "french": french,
                    "variants": (value.get("variants") or value.get("variantes") or "").strip(),
                    "english": (value.get("english") or "").strip(),
                }
            for child in value.values():
                walk(child)
        elif isinstance(value, list):
            for child in value:
                walk(child)

    walk(document)
    return records


def validate_source_changes(path: str, base_text: str, current_text: str,
                            source_entries: object) -> list[str]:
    """Require human-reviewed English for new/changed rows in validated sources.

    Existing source rows are grandfathered. Deletions fail closed. Candidate,
    quarantine, queue, and generated files are intentionally outside this list.
    """
    if not isinstance(source_entries, dict):
        raise ValueError("status registry must contain an object named source_entries")
    base = _source_records(base_text, path) if base_text.strip() else {}
    current = _source_records(current_text, path)
    removed = sorted(set(base) - set(current))
    changed = [
        key for key, row in current.items()
        if key not in base or base[key] != row
    ]
    errors = [
        f"{path}::{key}: suppression d'une entrée validée interdite par défaut."
        for key in removed
    ]
    for key in sorted(changed):
        row = current[key]
        context = f"{path}::{key}"
        if not row["french"]:
            errors.append(f"{context}: glose française absente — clarifier le sens avant toute traduction anglaise.")
            continue
        if not row["english"]:
            errors.append(f"{context}: traduction anglaise absente — ne pas modifier/promouvoir cette entrée sans anglais.")
            continue
        approval = source_entries.get(context)
        if not isinstance(approval, dict):
            errors.append(f"{context}: fiche de vérification anglaise humaine absente.")
            continue
        expected = row
        stale = [
            field for field, value in expected.items()
            if (approval.get(field) or "").strip() != value
        ]
        if approval.get("status") != "verified" or stale:
            errors.append(f"{context}: fiche anglaise non vérifiée ou non concordante.")
            continue
        if not (approval.get("reviewer") or "").strip():
            errors.append(f"{context}: reviewer manquant.")
        reviewed_at = (approval.get("reviewed_at") or "").strip()
        try:
            if date.fromisoformat(reviewed_at).isoformat() != reviewed_at:
                raise ValueError
        except ValueError:
            errors.append(f"{context}: reviewed_at doit être une date ISO AAAA-MM-JJ.")
        if approval.get("review_method") != "human":
            errors.append(f"{context}: review_method doit être « human ».")
    return errors

def git_show(ref: str, path: Path) -> str:
    result = subprocess.run(
        ["git", "show", f"{ref}:{path.as_posix()}"],
        check=True, capture_output=True, text=True, encoding="utf-8"
    )
    return result.stdout


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", required=True, help="Base git ref (PR base SHA or previous push SHA)")
    args = parser.parse_args()

    try:
        base_text = git_show(args.base, LEXICON)
        current_text = LEXICON.read_text(encoding="utf-8-sig")
        status_document = json.loads(STATUS_FILE.read_text(encoding="utf-8"))
        errors = validate_changes(read_rows(base_text), read_rows(current_text), status_document)
        source_entries = status_document.get("source_entries", {})
        for source_path in VALIDATED_SOURCE_FILES:
            try:
                source_base = git_show(args.base, Path(source_path))
            except subprocess.CalledProcessError:
                source_base = ""
            source_current = Path(source_path).read_text(encoding="utf-8-sig")
            errors.extend(validate_source_changes(source_path, source_base, source_current, source_entries))
    except (OSError, ValueError, subprocess.CalledProcessError, json.JSONDecodeError) as exc:
        print(f"ERREUR: contrôle anglais du lexique impossible: {exc}", file=sys.stderr)
        return 2

    if errors:
        print("ÉCHEC — aucune modification lexicale ne peut être fusionnée avant vérification anglaise :")
        for error in errors:
            print(f" - {error}")
        return 1

    changed = changed_lexical_ids(
        read_rows(git_show(args.base, LEXICON)),
        read_rows(LEXICON.read_text(encoding="utf-8-sig"))
    )
    print(f"PASS — {len(changed)} entrée(s) lexicale(s) nouvelle(s)/modifiée(s) contrôlée(s); aucune modification du lexique sans anglais vérifié.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
