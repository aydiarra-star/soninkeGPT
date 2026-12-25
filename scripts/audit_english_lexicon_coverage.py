#!/usr/bin/env python3
"""Build a non-destructive English review queue for the active Soninke lexicon.

Existing English values are treated as drafts until the matching human review
record is present. This tool never writes to the active lexicon or creates
translation proposals.
"""
from __future__ import annotations

import argparse
import csv
import json
from datetime import date
from pathlib import Path

LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
REGISTRY = Path("data/translation/english-review-status.json")
QUEUE_FIELDS = (
    "id", "soninke", "french", "variants", "existing_english",
    "review_status", "review_reason",
)


FORM_KEYS = (
    "soninke", "forme", "forme_soninke", "soninke_number_candidate",
    "full_expression_candidate", "expression_soninke", "mot_soninke", "headword",
)
FRENCH_KEYS = (
    "francais", "french", "glose_actuelle", "definition",
    "sens_francais", "meaning_fr", "traduction_francaise",
)
ENGLISH_KEYS = (
    "english", "anglais", "piste_glose_anglaise",
    "meaning_en", "traduction_anglaise",
)


def discover_supplemental_sources() -> list[Path]:
    """Inventory every structured source/candidate file, not a hand-picked subset."""
    roots = (Path("data/source"), Path("data/candidates"))
    excluded = {LEXICON.resolve()}
    paths = []
    for root in roots:
        if root.exists():
            paths.extend(
                path for path in root.rglob("*")
                if path.is_file()
                and path.suffix.lower() in {".csv", ".json"}
                and path.resolve() not in excluded
                and path.name != "english-soninke-review-queue.csv"
            )
    return sorted(set(paths))


def first_populated(record: dict, keys: tuple[str, ...]) -> str:
    for key in keys:
        value = record.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return ""



def iter_json_lexical_records(value):
    if isinstance(value, dict):
        if first_populated(value, FORM_KEYS):
            yield value
        for child in value.values():
            yield from iter_json_lexical_records(child)
    elif isinstance(value, list):
        for child in value:
            yield from iter_json_lexical_records(child)


def audit_source_file(path: Path) -> dict:
    if path.suffix.lower() == ".csv":
        with path.open(encoding="utf-8-sig", newline="") as stream:
            sample = stream.read(8192)
            stream.seek(0)
            try:
                dialect = csv.Sniffer().sniff(sample, delimiters=";,	")
            except csv.Error:
                header = sample.splitlines()[0] if sample.splitlines() else ""
                delimiter = max((";", ",", "	"), key=header.count)
                rows = list(csv.DictReader(stream, delimiter=delimiter))
            else:
                rows = list(csv.DictReader(stream, dialect=dialect))
        records = [row for row in rows if first_populated(row, FORM_KEYS)]
    elif path.suffix.lower() == ".json":
        records = list(iter_json_lexical_records(json.loads(path.read_text(encoding="utf-8"))))
    else:
        return {"source": str(path), "status": "unsupported_format"}
    with_english = sum(bool(first_populated(row, ENGLISH_KEYS)) for row in records)
    return {
        "source": str(path),
        "lexical_records": len(records),
        "records_with_french": sum(bool(first_populated(row, FRENCH_KEYS)) for row in records),
        "records_missing_french": sum(not bool(first_populated(row, FRENCH_KEYS)) for row in records),
        "english_field_present": with_english,
        "english_missing_or_not_populated": len(records) - with_english,
        "classification": "supplemental_or_candidate_source_not_promoted_by_this_audit",
    }


def review_error(row: dict[str, str], review: object) -> str:
    if not (row.get("english") or "").strip():
        return "missing_english"
    if not isinstance(review, dict):
        return "human_review_record_missing"
    if review.get("status") != "verified":
        return "status_not_verified"
    expected = {
        "soninke": (row.get("soninke") or "").strip(),
        "french": (row.get("francais") or "").strip(),
        "variants": (row.get("variantes") or "").strip(),
        "english": (row.get("english") or "").strip(),
    }
    if any((review.get(key) or "").strip() != value for key, value in expected.items()):
        return "review_record_stale_or_mismatched"
    if not (review.get("reviewer") or "").strip():
        return "reviewer_missing"
    if review.get("review_method") != "human":
        return "review_method_not_human"
    reviewed_at = (review.get("reviewed_at") or "").strip()
    try:
        if date.fromisoformat(reviewed_at).isoformat() != reviewed_at:
            return "review_date_invalid"
    except ValueError:
        return "review_date_invalid"
    return ""


def audit_rows(rows: list[dict[str, str]], registry: dict) -> tuple[dict, list[dict[str, str]]]:
    approvals = registry.get("entries", {})
    if not isinstance(approvals, dict):
        raise ValueError("registry.entries must be an object")
    queue = []
    verified = 0
    english_present = 0
    reasons: dict[str, int] = {}
    seen_ids = set()
    for row in rows:
        record_id = (row.get("id") or "").strip()
        if not record_id:
            raise ValueError("active lexicon row has no id")
        if record_id in seen_ids:
            raise ValueError(f"duplicate active lexicon id: {record_id}")
        seen_ids.add(record_id)
        if (row.get("english") or "").strip():
            english_present += 1
        reason = review_error(row, approvals.get(record_id))
        if not reason:
            verified += 1
            continue
        reasons[reason] = reasons.get(reason, 0) + 1
        queue.append({
            "id": record_id,
            "soninke": (row.get("soninke") or "").strip(),
            "french": (row.get("francais") or "").strip(),
            "variants": (row.get("variantes") or "").strip(),
            "existing_english": (row.get("english") or "").strip(),
            "review_status": "needs_review",
            "review_reason": reason,
        })
    summary = {
        "lexicon_rows": len(rows),
        "english_present": english_present,
        "english_verified_by_human": verified,
        "pending_human_review": len(queue),
        "missing_english": reasons.get("missing_english", 0),
        "english_present_but_unverified": english_present - verified,
        "pending_reasons": reasons,
        "source": str(LEXICON),
        "registry": str(REGISTRY),
    }
    return summary, queue


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--lexicon", type=Path, default=LEXICON)
    parser.add_argument("--registry", type=Path, default=REGISTRY)
    parser.add_argument("--queue-output", type=Path)
    args = parser.parse_args()
    with args.lexicon.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter=";"))
    registry = json.loads(args.registry.read_text(encoding="utf-8"))
    summary, queue = audit_rows(rows, registry)
    supplemental_sources = discover_supplemental_sources()
    summary["supplemental_source_count"] = len(supplemental_sources)
    summary["supplemental_source_inventory"] = [
        audit_source_file(path) for path in supplemental_sources
    ]
    if args.queue_output:
        args.queue_output.parent.mkdir(parents=True, exist_ok=True)
        with args.queue_output.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=QUEUE_FIELDS)
            writer.writeheader()
            writer.writerows(queue)
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
