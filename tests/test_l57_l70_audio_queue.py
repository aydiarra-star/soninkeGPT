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


if __name__ == "__main__":
    unittest.main()
