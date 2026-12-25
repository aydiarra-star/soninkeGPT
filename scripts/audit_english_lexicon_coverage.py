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


SUPPLEMENTAL_SOURCES = (
    Path("data/candidates/external-lexicon-candidates.csv"),
    Path("data/candidates/attestations-referent-2026-12-24.csv"),
    Path("data/source/lexique-homonymes-valides-2026-10-25.csv"),
    Path("data/source/pronoms-personnels-valides-2026-10-25.csv"),
    Path("data/source/liste-lexicale-validee-2026-10-25.csv"),
    Path("data/source/variantes-regionales-validees-2026-12-19.csv"),
    Path("data/candidates/lot-l57-l70-2026-12-19.csv"),
    Path("data/candidates/lot-referent-2026-12-18.csv"),
    Path("data/candidates/document-2026-12-18.csv"),
    Path("data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json"),
)


def iter_json_lexical_records(value):
    if isinstance(value, dict):
        if value.get("soninke"):
            yield value
        for child in value.values():
            yield from iter_json_lexical_records(child)
    elif isinstance(value, list):
        for child in value:
            yield from iter_json_lexical_records(child)


def audit_source_file(path: Path) -> dict:
    if path.suffix.lower() == ".csv":
        with path.open(encoding="utf-8-sig", newline="") as stream:
            sample = stream.read(4096)
            stream.seek(0)
            delimiter = ";" if sample.splitlines() and sample.splitlines()[0].count(";") >= sample.splitlines()[0].count(",") else ","
            rows = list(csv.DictReader(stream, delimiter=delimiter))
        records = [row for row in rows if (row.get("soninke") or "").strip()]
    elif path.suffix.lower() == ".json":
        records = list(iter_json_lexical_records(json.loads(path.read_text(encoding="utf-8"))))
    else:
        return {"source": str(path), "status": "unsupported_format"}
    with_english = sum(bool((row.get("english") or row.get("anglais") or "").strip()) for row in records)
    return {
        "source": str(path),
        "lexical_records": len(records),
        "records_with_french": sum(bool((row.get("francais") or row.get("french") or "").strip()) for row in records),
        "records_missing_french": sum(not bool((row.get("francais") or row.get("french") or "").strip()) for row in records),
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
    summary["supplemental_source_inventory"] = [
        audit_source_file(path) for path in SUPPLEMENTAL_SOURCES if path.exists()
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
