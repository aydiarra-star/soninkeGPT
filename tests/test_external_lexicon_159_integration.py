import csv
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
AUDIT = ROOT / "data/candidates/reconciliation-soninkara-212-2026-12-27.csv"
REPORT = ROOT / "docs/reconciliation-soninkara-212-2026-12-27.md"

class ExternalLexicon212ReconciliationTests(unittest.TestCase):
    def test_all_212_decisions_are_accounted_for_and_translated(self):
        with AUDIT.open(encoding="utf-8", newline="") as f:
            audit = list(csv.DictReader(f, delimiter=";"))
        self.assertEqual(len(audit), 212)
        self.assertTrue(all(r["validation_status"] == "valide_par_referent" for r in audit))
        self.assertTrue(all(r["english"].strip() for r in audit))
        self.assertEqual(sum(r["reconciliation_status"] == "exact_form_and_gloss_already_present" for r in audit), 59)
        self.assertEqual(sum(r["reconciliation_status"] == "additional_sense_same_headword" for r in audit), 68)
        self.assertEqual(sum(r["reconciliation_status"] == "distinct_form_already_in_variant_field" for r in audit), 5)
        self.assertEqual(sum(r["reconciliation_status"] == "additional_attestation_from_app_candidate_register" for r in audit), 18)
        self.assertEqual(sum(r["reconciliation_status"] == "new_headword" for r in audit), 62)

    def test_62_new_headwords_and_91_research_attestations(self):
        with LEXICON.open(encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f, delimiter=";"))
        new_lex = [r for r in rows if r["id"].startswith("SNK-LEX-") and 9032 <= int(r["id"].removeprefix("SNK-LEX-")) <= 9093]
        new_res = [r for r in rows if r["id"].startswith("SNK-RES-") and 448 <= int(r["id"].removeprefix("SNK-RES-")) <= 538]
        self.assertEqual(len(new_lex), 62)
        self.assertEqual(len(new_res), 91)
        self.assertTrue(all("valide_par_referent" in r["statut"] for r in new_lex + new_res))
        self.assertTrue(all("source_externe_a_verifier" in r["statut"] for r in new_lex + new_res))
        self.assertTrue(all(r["english"].strip() for r in new_lex + new_res))
        self.assertTrue(all("candidate_id=" in r["source"] and "source_license=rights_to_verify" in r["source"] for r in new_lex + new_res))
        self.assertTrue(all(not r["exemple_original"] for r in new_lex + new_res))
        self.assertTrue(all("RES-" in r["source"] for r in new_res))

    def test_existing_exact_matches_missing_english_are_filled(self):
        with LEXICON.open(encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f, delimiter=";"))
        ids = {"SNK-LEX-2534", "SNK-LEX-4120", "SNK-LEX-4160", "SNK-LEX-4162", "SNK-LEX-4176", "SNK-LEX-4197", "SNK-LEX-4217", "SNK-LEX-4357", "SNK-LEX-4371", "SNK-LEX-4467", "SNK-LEX-4479", "SNK-LEX-4575", "SNK-LEX-4597", "SNK-LEX-4601", "SNK-LEX-4635", "SNK-LEX-4924", "SNK-LEX-4992", "SNK-LEX-5451", "SNK-LEX-5508", "SNK-LEX-5520"}
        by_id = {r["id"]: r for r in rows}
        self.assertTrue(all(by_id[i]["english"].strip() for i in ids))

    def test_audit_report_exists(self):
        self.assertTrue(REPORT.is_file())
        self.assertIn("62 nouvelles entrées lexicales", REPORT.read_text(encoding="utf-8"))

if __name__ == "__main__":
    unittest.main()
