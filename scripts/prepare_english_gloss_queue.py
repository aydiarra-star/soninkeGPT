#!/usr/bin/env python3
"""Export untranslated lexical records into a review-only English translation queue.

This tool never writes to the canonical lexicon and never invents a French gloss.
It only copies records that already have a French gloss and an empty English field.
"""
from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path
from typing import Iterable

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = ROOT / "data/source/lexique-soninke-fr-base.csv"
FIELDS = (
    "source_id",
    "soninke",
    "french",
    "category",
    "variants",
    "source",
    "lexical_status",
    "translation_status",
    "english_candidate",
    "review_note",
)


def load_queue(path: Path) -> tuple[list[dict[str, str]], dict[str, int]]:
    with path.open("r", encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, delimiter=";")
        required = {"id", "soninke", "francais", "categorie", "source", "statut", "variantes", "english"}
        missing = required.difference(reader.fieldnames or [])
        if missing:
            raise ValueError("Missing required lexicon columns: " + ", ".join(sorted(missing)))

        queue: list[dict[str, str]] = []
        seen: set[str] = set()
        stats = {"total": 0, "already_has_english": 0, "missing_french": 0, "eligible": 0}
        for row in reader:
            stats["total"] += 1
            entry_id = (row.get("id") or "").strip()
            french = (row.get("francais") or "").strip()
            english = (row.get("english") or "").strip()
            if english:
                stats["already_has_english"] += 1
                continue
            if not french:
                stats["missing_french"] += 1
                continue
            if not entry_id:
                raise ValueError(f"Lexicon row {stats['total'] + 1} has no stable id")
            if entry_id in seen:
                raise ValueError(f"Duplicate lexical id in source: {entry_id}")
            seen.add(entry_id)
            queue.append({
                "source_id": entry_id,
                "soninke": (row.get("soninke") or "").strip(),
                "french": french,
                "category": (row.get("categorie") or "").strip(),
                "variants": (row.get("variantes") or "").strip(),
                "source": (row.get("source") or "").strip(),
                "lexical_status": (row.get("statut") or "").strip(),
                "translation_status": "a_generer",
                "english_candidate": "",
                "review_note": (
                    "À traduire uniquement depuis la glose française fournie ; "
                    "proposition non validée, ne pas promouvoir automatiquement."
                ),
            })
        stats["eligible"] = len(queue)
        return queue, stats


def select_batch(rows: list[dict[str, str]], offset: int = 0, limit: int | None = None) -> list[dict[str, str]]:
    if offset < 0:
        raise ValueError("offset must be >= 0")
    if limit is not None and limit < 1:
        raise ValueError("limit must be >= 1")
    return rows[offset:] if limit is None else rows[offset:offset + limit]


def write_queue(rows: Iterable[dict[str, str]], output) -> None:
    writer = csv.DictWriter(output, fieldnames=FIELDS, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--output", type=Path, help="Destination CSV; stdout when omitted")
    parser.add_argument("--offset", type=int, default=0, help="Zero-based offset into the eligible queue")
    parser.add_argument("--limit", type=int, help="Maximum number of records in this batch")
    args = parser.parse_args()

    try:
        rows, stats = load_queue(args.input)
        batch = select_batch(rows, args.offset, args.limit)
        if args.output:
            args.output.parent.mkdir(parents=True, exist_ok=True)
            with args.output.open("w", encoding="utf-8", newline="") as stream:
                write_queue(batch, stream)
        else:
            write_queue(batch, sys.stdout)
    except (OSError, ValueError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 2

    print(
        "English translation queue: "
        f"{stats['eligible']} eligible / {stats['total']} total; "
        f"{stats['already_has_english']} already populated; "
        f"{stats['missing_french']} without French gloss; "
        f"exported {len(batch)} (offset={args.offset}).",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
