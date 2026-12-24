import csv
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
CANDIDATES = ROOT / "data/candidates/attestations-referent-2026-12-24.csv"
REPORT = ROOT / "data/source/reports/attestation-referentielle-gacce-2026-12-24.md"
ACTIVE = ROOT / "data/source/lexique-soninke-fr-base.csv"


class ReferentAttestationTests(unittest.TestCase):
    def test_gacce_confirmation_is_preserved_but_quarantined(self):
        with CANDIDATES.open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        self.assertEqual(len(rows), 1)
        row = rows[0]
        self.assertEqual(row["candidate_id"], "OWNER-ATT-2026-12-24-001")
        self.assertEqual(row["soninke"], "gàccê")
        self.assertEqual(row["francais"], "honte")
        self.assertEqual(row["validation"], "confirme_par_referent_dans_conversation")
        self.assertEqual(row["statut_integration"], "quarantaine_validation_utilisateur_seule")
        self.assertIn("Aucune attestation indépendante", row["note"])

    def test_gacce_is_not_active_or_merged_with_gace(self):
        with ACTIVE.open(encoding="utf-8-sig", newline="") as handle:
            active_rows = list(csv.DictReader(handle, delimiter=";"))
        self.assertTrue(any(r["soninke"] == "gace" for r in active_rows))
        self.assertFalse(any(r["soninke"] == "gàccê" for r in active_rows))

    def test_report_documents_conflicting_user_confirmations_and_limits(self):
        report = REPORT.read_text(encoding="utf-8")
        self.assertIn("`gàccê`", report)
        self.assertIn("respect", report)
        self.assertIn("honte", report)
        self.assertIn("hors lexique actif", report)
        self.assertIn("Aucun droit commercial", report)


if __name__ == "__main__":
    unittest.main()
