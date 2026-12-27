#!/usr/bin/env python3
import csv
from pathlib import Path

CANDIDATES = Path("data/candidates/quarantaine-import-document-2026-12-18.csv")
LEXICON = Path("data/source/lexique-soninke-fr-base.csv")
EXPECTED = 485
# Tinte's lot-27 row without a French gloss is kept outside the active lexicon.
# The quarantine file itself remains unchanged and all 485 documentary candidates
# stay review-only; only the active-ID collision count is recalculated.
EXPECTED_COLLISIONS = 133
EXPECTED_FREE = 352

def read(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, delimiter=";"))

def main():
    candidates = read(CANDIDATES)
    lexicon = read(LEXICON)
    assert len(candidates) == EXPECTED, f"candidate count: {len(candidates)}"
    ids = [r["candidate_id"] for r in candidates]
    assert len(ids) == len(set(ids)), "duplicate technical candidate IDs"
    assert all(r["candidate_id"].startswith("DOC18-CAND-") for r in candidates)
    assert all(r["integration_status"] == "quarantine_not_active" for r in candidates)
    assert all(r["statut"] == "candidat_document_a_verifier" for r in candidates)
    assert all(r["source_record_id"] and r["soninke"] and r["francais"] for r in candidates)
    active = {r["id"] for r in lexicon}
    collisions = sum(r["source_record_id"] in active for r in candidates)
    assert collisions == EXPECTED_COLLISIONS, f"ID collision count: {collisions}"
    assert len(candidates) - collisions == EXPECTED_FREE
    active_ids = [r["id"] for r in lexicon]
    assert len(active_ids) == len(set(active_ids)), "duplicate IDs in active lexicon"
    print(f"PASS: {EXPECTED} candidates preserved; {collisions} ID collisions isolated; {EXPECTED_FREE} non-colliding candidates retained outside active lexicon.")
    print("PASS: no candidate promoted to validated status; active lexicon IDs remain unique.")

if __name__ == "__main__":
    main()
