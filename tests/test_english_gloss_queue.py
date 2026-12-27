import csv
import io
import tempfile
import unittest
from pathlib import Path

from scripts.prepare_english_gloss_queue import load_queue, select_batch, write_queue

ROOT = Path(__file__).resolve().parents[1]
LEXICON = ROOT / "data/source/lexique-soninke-fr-base.csv"


class EnglishGlossQueueTests(unittest.TestCase):
    def test_queue_contains_only_records_with_existing_french_and_no_english(self):
        rows, stats = load_queue(LEXICON)
        self.assertEqual(
            stats["total"],
            len(rows) + stats["already_has_english"] + stats["missing_french"],
        )
        self.assertEqual(stats["eligible"], len(rows))
        self.assertGreater(len(rows), 0)
        self.assertTrue(all(row["french"].strip() for row in rows))
        self.assertTrue(all(not row["english_candidate"] for row in rows))
        self.assertTrue(all(row["translation_status"] == "a_generer" for row in rows))
        self.assertEqual(len({row["source_id"] for row in rows}), len(rows))

    def test_batch_selection_is_deterministic_and_does_not_change_source_rows(self):
        rows, _ = load_queue(LEXICON)
        batch = select_batch(rows, offset=10, limit=7)
        self.assertEqual(batch, rows[10:17])
        self.assertEqual(select_batch(rows, offset=0, limit=2), rows[:2])

    def test_export_preserves_ids_variants_and_provenance(self):
        rows, _ = load_queue(LEXICON)
        stream = io.StringIO()
        write_queue(rows[:2], stream)
        stream.seek(0)
        exported = list(csv.DictReader(stream, delimiter=";"))
        self.assertEqual([row["source_id"] for row in exported], [row["source_id"] for row in rows[:2]])
        self.assertEqual(exported[0]["variants"], rows[0]["variants"])
        self.assertEqual(exported[0]["source"], rows[0]["source"])
        self.assertEqual(exported[0]["translation_status"], "a_generer")

    def test_rows_without_french_gloss_are_excluded_not_guessed(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "mini.csv"
            path.write_text(
                '"id";"soninke";"francais";"categorie";"source";"statut";"variantes";"english"\n'
                '"A";"form-a";"sens A";"nom";"source A";"a_verifier";"var-a";""\n'
                '"B";"form-b";"";"nom";"source B";"a_clarifier";"";""\n'
                '"C";"form-c";"sens C";"nom";"source C";"a_verifier";"";"existing"\n',
                encoding="utf-8",
            )
            rows, stats = load_queue(path)
        self.assertEqual([row["source_id"] for row in rows], ["A"])
        self.assertEqual(stats["missing_french"], 1)
        self.assertEqual(stats["already_has_english"], 1)

    def test_duplicate_ids_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "duplicate.csv"
            path.write_text(
                '"id";"soninke";"francais";"categorie";"source";"statut";"variantes";"english"\n'
                '"A";"form-a";"sens A";"nom";"source A";"a_verifier";"";""\n'
                '"A";"form-b";"sens B";"nom";"source B";"a_verifier";"";""\n',
                encoding="utf-8",
            )
            with self.assertRaisesRegex(ValueError, "Duplicate lexical id"):
                load_queue(path)


if __name__ == "__main__":
    unittest.main()
