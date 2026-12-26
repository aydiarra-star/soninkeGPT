import csv
import json
import tempfile
import unittest
from pathlib import Path

from scripts.validate_l57_l70_audio_queue import audit


class L57L70AudioQueueTests(unittest.TestCase):
    def test_counts_only_explicitly_approved_distinct_forms(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            candidate = root / "candidate.csv"
            manifest = root / "voice-memory.json"
            with candidate.open("w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=["candidate_id", "soninke", "validation_status"])
                writer.writeheader()
                writer.writerows([
                    {"candidate_id": "1", "soninke": "taane", "validation_status": "valide_par_referent"},
                    {"candidate_id": "2", "soninke": "TAANE", "validation_status": "valide_par_referent"},
                    {"candidate_id": "3", "soninke": "befe", "validation_status": "valide_par_referent"},
                ])
            manifest.write_text(json.dumps({"audio": [{"text": "taane", "url": "audio/a.wav"}]}), encoding="utf-8")
            result = audit(candidate, manifest, expected_rows=3, expected_distinct=2, expected_missing=1)
            self.assertEqual(result["already_indexed"], 1)
            self.assertEqual(result["missing_forms"], ["befe"])

    def test_rejects_unvalidated_candidate(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            candidate = root / "candidate.csv"
            manifest = root / "voice-memory.json"
            with candidate.open("w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=["candidate_id", "soninke", "validation_status"])
                writer.writeheader()
                writer.writerow({"candidate_id": "1", "soninke": "taane", "validation_status": "a_verifier"})
            manifest.write_text(json.dumps({"audio": []}), encoding="utf-8")
            with self.assertRaises(ValueError):
                audit(candidate, manifest, expected_rows=1, expected_distinct=1, expected_missing=1)


    def test_audits_a_full_100_formes_queue_against_missing_audio(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            candidate = root / "batch-15.csv"
            manifest = root / "voice-memory.json"
            with candidate.open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(
                    handle,
                    fieldnames=["candidate_id", "soninke", "validation_status"],
                )
                writer.writeheader()
                writer.writerows([
                    {
                        "candidate_id": f"B15-{index:03d}",
                        "soninke": f"test-form-{index:03d}",
                        "validation_status": "valide_par_referent_linguistique",
                    }
                    for index in range(1, 101)
                ])
            manifest.write_text(json.dumps({"audio": []}), encoding="utf-8")
            result = audit(
                candidate, manifest,
                expected_rows=100,
                expected_distinct=100,
                expected_missing=100,
            )
            self.assertEqual(result["approved_rows"], 100)
            self.assertEqual(result["missing_exact_audio"], 100)
            self.assertEqual(len(result["missing_forms"]), 100)


    def test_prepared_batch_15_has_100_validated_unique_forms_without_audio(self):
        root = Path(__file__).resolve().parents[1]
        result = audit(
            root / "data/candidates/lot-audio-batch-15-validated-2026-12-20.csv",
            root / "data/voice-memory.json",
            expected_rows=100,
            expected_distinct=100,
            expected_missing=100,
        )
        self.assertEqual(result["approved_rows"], 100)
        self.assertEqual(result["missing_exact_audio"], 100)

if __name__ == "__main__":
    unittest.main()
