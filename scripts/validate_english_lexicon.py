#!/usr/bin/env python3
"""Block lexical changes unless their English equivalent is explicitly validated."""
import argparse
import csv
import io
import json
import subprocess
import sys
from pathlib import Path

LEXICON = "data/source/lexique-soninke-fr-base.csv"
STATUS = "data/validation/english-lexicon-status.json"
RELEVANT_FIELDS = ("soninke", "francais", "variantes", "english")

def read_csv(text):
    reader = csv.DictReader(io.StringIO(text.lstrip("\ufeff")), delimiter=";")
    if not reader.fieldnames or "id" not in reader.fieldnames:
        raise ValueError("colonne id absente du lexique")
    rows = {}
    for line_number, row in enumerate(reader, start=2):
        entry_id = (row.get("id") or "").strip()
        if not entry_id:
            raise ValueError(f"identifiant lexical vide à la ligne {line_number}")
        if entry_id in rows:
            raise ValueError(f"identifiant lexical dupliqué {entry_id} à la ligne {line_number}")
        rows[entry_id] = row
    return rows

def load_base(ref):
    return subprocess.check_output(["git", "show", f"{ref}:{LEXICON}"], text=True, encoding="utf-8")

def validate(base_text, head_text, status_text):
    base = read_csv(base_text)
    head = read_csv(head_text)
    statuses = json.loads(status_text or "{}")
    errors = []
    changed = []
    for entry_id, row in head.items():
        old = base.get(entry_id)
        if old is not None and all((old.get(k) or "").strip() == (row.get(k) or "").strip() for k in RELEVANT_FIELDS):
            continue
        changed.append(entry_id)
        english = (row.get("english") or "").strip()
        record = statuses.get(entry_id, {})
        status = record.get("status", "")
        approved_english = (record.get("english") or "").strip()
        if not english:
            errors.append(f"{entry_id}: champ english vide")
        if status != "validated":
            errors.append(f"{entry_id}: statut anglais absent ou différent de validated (reçu: {status or 'absent'})")
        if english and approved_english != english:
            errors.append(f"{entry_id}: l'anglais validé dans le registre ne correspond pas exactement au champ english")
    return changed, errors

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-ref", required=True)
    args = parser.parse_args()
    try:
        base_text = load_base(args.base_ref)
        head_text = Path(LEXICON).read_text(encoding="utf-8")
        status_text = Path(STATUS).read_text(encoding="utf-8")
        changed, errors = validate(base_text, head_text, status_text)
    except Exception as exc:
        print(f"Échec du contrôle anglais: {exc}", file=sys.stderr)
        return 2
    print(f"Entrées lexicales nouvelles ou modifiées contrôlées: {len(changed)}")
    if errors:
        print("La fusion est bloquée: chaque entrée modifiée doit avoir un anglais non vide explicitement validé.")
        for error in errors:
            print(f"- {error}")
        return 1
    print("Contrôle anglais réussi.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
