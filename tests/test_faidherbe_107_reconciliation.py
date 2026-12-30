import csv
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"
AUDIT = ROOT / "data/candidates/faidherbe-107-public-domain-reconciliation-2026-12-27.jsonl"
REPORT = ROOT / "docs/faidherbe-107-public-domain-reconciliation-2026-12-27.md"

class Faidherbe107ReconciliationTests(unittest.TestCase):
    def test_all_107_public_domain_attestations_are_translated_and_provenanced(self):
        audit = [json.loads(line) for line in AUDIT.read_text(encoding="utf-8").splitlines() if line.strip()]
        self.assertEqual(len(audit), 107)
        self.assertTrue(all(r["source_id"] == "SRC-FAIDHERBE-1887" for r in audit))
        self.assertTrue(all(r["license_status"] == "domaine_public" for r in audit))
        self.assertTrue(all(r["validation_status"] == "valide_par_referent" for r in audit))
        self.assertTrue(all(r["english"].strip() for r in audit))
        self.assertEqual(sum(r["confidence"] == "haute" for r in audit), 4)
        self.assertEqual(sum(r["confidence"] == "basse" for r in audit), 103)

    def test_107_research_rows_preserve_original_forms_and_ocr_caution(self):
        with LEXICON.open(encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f, delimiter=";"))
        added = [r for r in rows if r["id"].startswith("SNK-RES-") and 628 <= int(r["id"].removeprefix("SNK-RES-")) <= 734]
        self.assertEqual(len(added), 107)
        by_id = {r["id"]: r for r in added}
        audit = [json.loads(line) for line in AUDIT.read_text(encoding="utf-8").splitlines() if line.strip()]
        self.assertTrue(all(by_id[a["lexicon_id"]]["soninke"] == a["soninke"] for a in audit))
        self.assertTrue(all("valide_par_referent" in r["statut"] for r in added))
        self.assertTrue(all("source_historique_ocr_a_verifier" in r["statut"] for r in added))
        self.assertTrue(all(r["english"].strip() for r in added))
        self.assertTrue(all("candidate_id=RECH23-" in r["source"] for r in added))
        self.assertTrue(all("source_license=domaine_public" in r["source"] for r in added))
        self.assertTrue(all("SRC-FAIDHERBE-1887" in r["source"] and "RES-" in r["source"] for r in added))
        self.assertTrue(all("source_notes=" not in r["source"] for r in added))
        self.assertTrue(all(not r["exemple_original"] for r in added))

    def test_rights_exclusions_are_documented(self):
        report = REPORT.read_text(encoding="utf-8")
        self.assertIn("43 sont exclus", report)
        self.assertIn("CC BY 4.0", report)
        self.assertIn("CC BY-SA 4.0", report)
        self.assertIn("Aucun exemple ni audio", report)

if __name__ == "__main__":
    unittest.main()
