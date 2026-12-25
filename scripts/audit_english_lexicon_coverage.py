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
