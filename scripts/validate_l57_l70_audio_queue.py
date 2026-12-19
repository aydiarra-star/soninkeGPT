#!/usr/bin/env python3
"""Audit the referent-approved L57-L70 audio generation queue."""
from __future__ import annotations

import argparse
import csv
import json
import unicodedata
from pathlib import Path


APPROVED = {
    "valide_par_referent",
    "valide_par_referent_linguistique",
    "validated_by_referent",
}


def norm(value: str) -> str:
    # Must stay byte-for-byte equivalent in behavior to generate_voice.key().
    value = str(value or "").replace("ñ", "ɲ").replace("Ñ", "ɲ")
    value = unicodedata.normalize("NFD", value)
    value = "".join(c for c in value if unicodedata.category(c) != "Mn")
    return " ".join(value.replace("’", "'").replace("‘", "'").lower().split())


def audit(candidate_path: Path, manifest_path: Path, expected_rows=138,
          expected_distinct=134, expected_missing=100) -> dict:
    with candidate_path.open(encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    if len(rows) != expected_rows:
        raise ValueError(f"{len(rows)} lignes candidates au lieu de {expected_rows}")

    invalid = [
        (row.get("candidate_id", ""), row.get("soninke", ""), row.get("validation_status", ""))
        for row in rows
        if not row.get("soninke", "").strip()
        or row.get("validation_status", "").strip().casefold() not in APPROVED
    ]
    if invalid:
        raise ValueError(f"Candidats vides ou non validés : {invalid[:10]}")

    forms = {}
    for row in rows:
        forms.setdefault(norm(row["soninke"]), row["soninke"].strip())
    if len(forms) != expected_distinct:
        raise ValueError(f"{len(forms)} formes distinctes au lieu de {expected_distinct}")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    audio_forms = {
        norm(item.get("text", ""))
        for item in manifest.get("audio", [])
        if item.get("text")
    }
    missing = sorted(form for normalized, form in forms.items() if normalized not in audio_forms)
    existing = sorted(form for normalized, form in forms.items() if normalized in audio_forms)
    if len(missing) != expected_missing:
        raise ValueError(f"{len(missing)} formes sans audio exact au lieu de {expected_missing}")

    return {
        "candidate_rows": len(rows),
        "distinct_forms": len(forms),
        "approved_rows": len(rows) - len(invalid),
        "already_indexed": len(existing),
        "missing_exact_audio": len(missing),
        "missing_forms": missing,
        "existing_forms": existing,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidate", type=Path, default=Path("data/candidates/lot-l57-l70-2026-12-19.csv"))
    parser.add_argument("--manifest", type=Path, default=Path("data/voice-memory.json"))
    parser.add_argument("--expected-rows", type=int, default=138)
    parser.add_argument("--expected-distinct", type=int, default=134)
    parser.add_argument("--expected-missing", type=int, default=100)
    args = parser.parse_args()
    result = audit(args.candidate, args.manifest, args.expected_rows,
                   args.expected_distinct, args.expected_missing)
    print(
        f"OK : {result['candidate_rows']} lignes validées ; "
        f"{result['distinct_forms']} formes distinctes ; "
        f"{result['already_indexed']} déjà indexées ; "
        f"{result['missing_exact_audio']} à générer."
    )
    for form in result["missing_forms"]:
        print(form)


if __name__ == "__main__":
    main()
