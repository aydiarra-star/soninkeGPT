import tempfile
import unittest
from pathlib import Path

from scripts.audit_english_lexicon_coverage import audit_rows, audit_source_file, review_error


def row(record_id, english=""):
    return {"id": record_id, "soninke": "sire", "francais": "bon",
            "variantes": "", "english": english, "statut": "valide_par_referent_linguistique"}


def approval(record, status="verified"):
    return {"status": status, "soninke": record["soninke"],
            "french": record["francais"], "variants": record["variantes"],
            "english": record["english"], "reviewer": "human-reviewer",
            "reviewed_at": "2026-12-25", "review_method": "human"}


class EnglishCoverageAuditTests(unittest.TestCase):
    def test_existing_english_is_not_verified_without_human_registry(self):
        record = row("SNK-1", "good")
        self.assertEqual(review_error(record, None), "human_review_record_missing")

    def test_matching_human_review_is_verified(self):
        record = row("SNK-1", "good")
        self.assertEqual(review_error(record, approval(record)), "")

    def test_lexical_referent_status_does_not_verify_english_translation(self):
        record = row("SNK-1", "good")
        self.assertEqual(record["statut"], "valide_par_referent_linguistique")
        self.assertEqual(review_error(record, None), "human_review_record_missing")
        summary, queue = audit_rows([record], {"entries": {}})
        self.assertEqual(summary["english_present"], 1)
        self.assertEqual(summary["english_verified_by_human"], 0)
        self.assertEqual(queue[0]["review_reason"], "human_review_record_missing")

    def test_stale_review_is_queued(self):
        record = row("SNK-1", "good")
        stale = approval(record)
        stale["variants"] = "old-variant"
        summary, queue = audit_rows([record], {"entries": {"SNK-1": stale}})
        self.assertEqual(summary["english_verified_by_human"], 0)
        self.assertEqual(queue[0]["review_reason"], "review_record_stale_or_mismatched")

    def test_missing_english_is_queued_without_invention(self):
        record = row("SNK-1")
        summary, queue = audit_rows([record], {"entries": {}})
        self.assertEqual(summary["missing_english"], 1)
        self.assertEqual(queue[0]["existing_english"], "")
        self.assertEqual(queue[0]["review_status"], "needs_review")

    def test_csv_supplemental_source_inventory_counts_english_columns(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "supplemental.csv"
            path.write_text(
                "id;soninke;francais\nA;ka;maison\nB;ta;pied\n",
                encoding="utf-8",
            )
            result = audit_source_file(path)
            self.assertEqual(result["lexical_records"], 2)
            self.assertEqual(result["english_field_present"], 0)

    def test_csv_inventory_recognizes_form_alias_and_english_draft(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "definitions.csv"
            path.write_text(
                "forme;glose_actuelle;piste_glose_anglaise\n"
                "baano;ressembler;to resemble\n"
                "bagu;sortir;\n",
                encoding="utf-8",
            )
            result = audit_source_file(path)
            self.assertEqual(result["lexical_records"], 2)
            self.assertEqual(result["records_with_french"], 2)
            self.assertEqual(result["english_field_present"], 1)

    def test_json_source_inventory_counts_french_lexical_records(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "reference.json"
            path.write_text(
                '{"proverbs":[{"soninke":"x","french":"meaning"},'
                '{"soninke":"y","french":"sense","english":"draft"},{"soninke":"z","continuation":"pending"}]}',
                encoding="utf-8",
            )
            result = audit_source_file(path)
            self.assertEqual(result["lexical_records"], 3)
            self.assertEqual(result["records_with_french"], 2)
            self.assertEqual(result["records_missing_french"], 1)
            self.assertEqual(result["english_field_present"], 1)

    def test_csv_inventory_supports_tab_and_comma_delimiters(self):
        for delimiter, filename in (("\t", "tab.csv"), (",", "comma.csv")):
            with self.subTest(delimiter=repr(delimiter)), tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / filename
                path.write_text(
                    delimiter.join(("headword", "meaning_fr", "meaning_en")) + "\n"
                    + delimiter.join(("ka", "maison", "house")) + "\n",
                    encoding="utf-8",
                )
                result = audit_source_file(path)
                self.assertEqual(result["lexical_records"], 1)
                self.assertEqual(result["records_with_french"], 1)
                self.assertEqual(result["english_field_present"], 1)
                self.assertEqual(result["records_missing_french"], 0)

    def test_duplicate_ids_fail_closed(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            audit_rows([row("SNK-1"), row("SNK-1")], {"entries": {}})

    def test_summary_separates_present_from_verified(self):
        one = row("SNK-1", "good")
        two = row("SNK-2")
        summary, queue = audit_rows([one, two], {"entries": {}})
        self.assertEqual(summary["lexicon_rows"], 2)
        self.assertEqual(summary["english_present"], 1)
        self.assertEqual(summary["english_verified_by_human"], 0)
        self.assertEqual(summary["pending_human_review"], 2)


if __name__ == "__main__":
    unittest.main()
