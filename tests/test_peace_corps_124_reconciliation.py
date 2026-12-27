import json
import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
AUDIT = ROOT / "data/candidates/peace-corps-124-reconciliation-2026-12-27.jsonl"
REPORT = ROOT / "docs/peace-corps-124-reconciliation-2026-12-27.md"

class PeaceCorps124ReconciliationTests(unittest.TestCase):
    def test_all_124_deduplicated_rows_are_preserved_and_translated(self):
        rows = [json.loads(line) for line in AUDIT.read_text(encoding="utf-8").splitlines() if line.strip()]
        self.assertEqual(len(rows), 124)
        self.assertTrue(all(r["english"].strip() for r in rows))
        self.assertTrue(all(r["validation_status"] == "valide_par_referent" for r in rows))
        counts = {}
        for row in rows:
            counts[row["reconciliation_status"]] = counts.get(row["reconciliation_status"], 0) + 1
        self.assertEqual(counts, {
            "exact_form_and_gloss_already_present": 35,
            "additional_sense_same_headword": 23,
            "distinct_form_already_in_variant_field": 1,
            "new_attestation_not_in_lexicon": 65,
        })

    def test_89_research_attestations_preserve_source_and_no_audio(self):
        with LEXICON.open(encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f, delimiter=";"))
        added = [r for r in rows if r["id"].startswith("SNK-RES-") and 539 <= int(r["id"].removeprefix("SNK-RES-")) <= 627]
        self.assertEqual(len(added), 89)
        self.assertTrue(all("valide_par_referent" in r["statut"] for r in added))
        self.assertTrue(all("source_externe_a_verifier" in r["statut"] for r in added))
        self.assertTrue(all(r["english"].strip() for r in added))
        self.assertTrue(all("candidate_id=MERGED-" in r["source"] for r in added))
        self.assertTrue(all("source_license=rights_to_verify" in r["source"] for r in added))
        self.assertTrue(all("RES-" in r["source"] and "Peace Corps" in r["source"] for r in added))
        self.assertTrue(all(not r["exemple_original"] for r in added))

    def test_16_existing_exact_matches_receive_english_glosses(self):
        with LEXICON.open(encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f, delimiter=";"))
        ids = {"SNK-LEX-0704", "SNK-LEX-1482", "SNK-LEX-0709", "SNK-LEX-0712", "SNK-LEX-0714", "SNK-LEX-0872", "SNK-LEX-5047", "SNK-LEX-0803", "SNK-LEX-0921", "SNK-LEX-4082", "SNK-LEX-0698", "SNK-LEX-0772", "SNK-LEX-0744", "SNK-LEX-0907", "SNK-LEX-0685", "SNK-LEX-0962"}
        by_id = {r["id"]: r for r in rows}
        self.assertTrue(all(by_id[i]["english"].strip() for i in ids))

    def test_report_and_rights_caveat_are_explicit(self):
        report = REPORT.read_text(encoding="utf-8")
        self.assertIn("124 formes/entrées distinctes", report)
        self.assertIn("rights_to_verify", report)
        self.assertIn("ne sont pas des clips individuels", report)

if __name__ == "__main__":
    unittest.main()
