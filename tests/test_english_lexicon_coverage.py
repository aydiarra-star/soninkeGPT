import hashlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from scripts import audit_english_lexicon_coverage as audit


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
        self.assertEqual(audit.review_error(record, None), "human_review_record_missing")

    def test_matching_human_review_is_verified(self):
        record = row("SNK-1", "good")
        self.assertEqual(audit.review_error(record, approval(record)), "")

    def test_lexical_referent_status_does_not_verify_english_translation(self):
        record = row("SNK-1", "good")
        self.assertEqual(record["statut"], "valide_par_referent_linguistique")
        self.assertEqual(audit.review_error(record, None), "human_review_record_missing")
        summary, queue = audit.audit_rows([record], {"entries": {}})
        self.assertEqual(summary["english_present"], 1)
        self.assertEqual(summary["english_verified_by_human"], 0)
        self.assertEqual(queue[0]["review_reason"], "human_review_record_missing")

    def test_lexical_status_in_the_registry_is_not_a_verified_translation(self):
        record = row("SNK-1", "good")
        impostor = approval(record)
        impostor["status"] = "valide_par_referent_linguistique"
        self.assertEqual(audit.review_error(record, impostor), "status_not_verified")
        summary, queue = audit.audit_rows([record], {"entries": {"SNK-1": impostor}})
        self.assertEqual(summary["english_verified_by_human"], 0)
        self.assertEqual(queue[0]["review_reason"], "status_not_verified")

    def test_review_method_must_be_human(self):
        record = row("SNK-1", "good")
        machine = approval(record)
        machine["review_method"] = "automatic"
        self.assertEqual(audit.review_error(record, machine), "review_method_not_human")

    def test_reviewer_and_date_are_mandatory(self):
        record = row("SNK-1", "good")
        unsigned = approval(record)
        unsigned["reviewer"] = "  "
        self.assertEqual(audit.review_error(record, unsigned), "reviewer_missing")
        undated = approval(record)
        undated["reviewed_at"] = "25/12/2026"
        self.assertEqual(audit.review_error(record, undated), "review_date_invalid")

    def test_stale_review_is_queued(self):
        record = row("SNK-1", "good")
        stale = approval(record)
        stale["variants"] = "old-variant"
        summary, queue = audit.audit_rows([record], {"entries": {"SNK-1": stale}})
        self.assertEqual(summary["english_verified_by_human"], 0)
        self.assertEqual(queue[0]["review_reason"], "review_record_stale_or_mismatched")

    def test_missing_english_is_queued_without_invention(self):
        record = row("SNK-1")
        summary, queue = audit.audit_rows([record], {"entries": {}})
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
            result = audit.audit_source_file(path)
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
            result = audit.audit_source_file(path)
            self.assertEqual(result["lexical_records"], 2)
            self.assertEqual(result["records_with_french"], 2)
            self.assertEqual(result["english_field_present"], 1)
            self.assertEqual(result["english_verified_by_human"], 0)

    def test_json_source_inventory_counts_french_lexical_records(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "reference.json"
            path.write_text(
                '{"proverbs":[{"soninke":"x","french":"meaning"},'
                '{"soninke":"y","french":"sense","english":"draft"},{"soninke":"z","continuation":"pending"}]}',
                encoding="utf-8",
            )
            result = audit.audit_source_file(path)
            self.assertEqual(result["lexical_records"], 3)
            self.assertEqual(result["records_with_french"], 2)
            self.assertEqual(result["records_missing_french"], 1)
            self.assertEqual(result["english_field_present"], 1)

    def test_jsonl_source_is_inventoried(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "samples.jsonl"
            path.write_text(
                '{"id":"a","soninke":"ka","french":"maison"}\n'
                '{"id":"b","soninke":"ta","french":"pied","english":"foot"}\n',
                encoding="utf-8",
            )
            result = audit.audit_source_file(path)
            self.assertEqual(result["format"], "jsonl")
            self.assertEqual(result["lexical_records"], 2)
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
                result = audit.audit_source_file(path)
                self.assertEqual(result["lexical_records"], 1)
                self.assertEqual(result["records_with_french"], 1)
                self.assertEqual(result["english_field_present"], 1)
                self.assertEqual(result["records_missing_french"], 0)

    def test_quoted_semicolons_do_not_invent_english_values(self):
        """Regression: csv.Sniffer sets doublequote=False and shifts quoted fields."""
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "quoted.csv"
            path.write_text(
                'id;soninke;francais;definition;english\n'
                'A;sire;bon;"glose contenant ""un guillemet"" et une espace";\n'
                'B;ba;titre;"renvoi ""spécial"" ; suite";\n',
                encoding="utf-8",
            )
            result = audit.audit_source_file(path)
            self.assertEqual(result["lexical_records"], 2)
            self.assertEqual(result["english_field_present"], 0)
            self.assertEqual(result["english_values_that_are_statuses"], 0)

    def test_status_value_in_english_column_is_not_a_translation(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "status.csv"
            path.write_text(
                "id;soninke;francais;english\n"
                "A;sire;bon;valide_par_referent_linguistique\n"
                'B;alla;dieu;"a_clarifier"\n',
                encoding="utf-8",
            )
            result = audit.audit_source_file(path)
            self.assertEqual(result["english_field_present"], 0)
            self.assertEqual(result["english_values_that_are_statuses"], 2)
            self.assertIn("valide_par_referent_linguistique", result["english_status_examples"])

    def test_status_tokens_are_recognized_without_flagging_glosses(self):
        for value in ("valide_par_referent", "validé par le référent linguistique",
                      "VALIDÉE_PAR_REFÉRENT_LINGUISTIQUE", "verified", "a_clarifier",
                      "fourni_par_referent;valide_par_referent_linguistique"):
            with self.subTest(value=value):
                self.assertTrue(audit.is_status_value(value))
        for gloss in ("good", "God", "to resemble", "house", "refuse, revolt, rebel",
                      "draft", "meeting", "group of mice"):
            with self.subTest(gloss=gloss):
                self.assertFalse(audit.is_status_value(gloss))

    def test_duplicate_ids_fail_closed(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            audit.audit_rows([row("SNK-1"), row("SNK-1")], {"entries": {}})

    def test_summary_separates_present_from_verified(self):
        one = row("SNK-1", "good")
        two = row("SNK-2")
        summary, queue = audit.audit_rows([one, two], {"entries": {}})
        self.assertEqual(summary["lexicon_rows"], 2)
        self.assertEqual(summary["english_present"], 1)
        self.assertEqual(summary["english_verified_by_human"], 0)
        self.assertEqual(summary["pending_human_review"], 2)


class MultiSourceInventoryTests(unittest.TestCase):
    """The inventory must cover every structured source, not a hand-picked subset."""

    def test_every_structured_source_and_candidate_file_is_discovered(self):
        on_disk = {
            path.as_posix()
            for root in (Path("data/source"), Path("data/candidates"))
            for path in root.rglob("*")
            if path.is_file() and path.suffix.lower() in {".csv", ".json", ".jsonl"}
        }
        discovered = {path.as_posix() for path in audit.discover_all_sources()}
        self.assertEqual(on_disk, discovered)
        self.assertGreaterEqual(len(discovered), 69)

    def test_english_review_queue_file_is_inventoried(self):
        sources = {path.as_posix() for path in audit.discover_supplemental_sources()}
        self.assertIn("data/candidates/english-soninke-review-queue.csv", sources)

    def test_active_lexicon_is_not_listed_as_supplemental(self):
        supplemental = {path.as_posix() for path in audit.discover_supplemental_sources()}
        self.assertNotIn(audit.LEXICON.as_posix(), supplemental)

    def test_real_registry_verifies_no_translation(self):
        registry = json.loads(audit.REGISTRY.read_text(encoding="utf-8"))
        document, queue = audit.build_inventory(registry)
        self.assertEqual(document["totals"]["english_verified_by_human"], 0)
        self.assertEqual(document["active_lexicon"]["english_verified_by_human"], 0)
        self.assertEqual(document["totals"]["english_values_that_are_statuses"], 0)
        self.assertEqual(len(queue), document["totals"]["queue_rows"])
        for item in queue:
            self.assertEqual(item["review_status"], "needs_review")

    def test_inventory_is_fully_deterministic(self):
        registry = json.loads(audit.REGISTRY.read_text(encoding="utf-8"))
        first, first_queue = audit.build_inventory(registry)
        second, second_queue = audit.build_inventory(registry)
        self.assertEqual(json.dumps(first, ensure_ascii=False),
                         json.dumps(second, ensure_ascii=False))
        self.assertEqual(first_queue, second_queue)

    def test_audit_never_writes_to_data_directory(self):
        def snapshot():
            digests = {}
            for root in (Path("data/source"), Path("data/candidates"), Path("data/translation")):
                for path in sorted(root.rglob("*")):
                    if path.is_file():
                        digests[path.as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
            return digests

        before = snapshot()
        registry = json.loads(audit.REGISTRY.read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as directory:
            queue = Path(directory) / "queue.csv"
            inventory = Path(directory) / "inventory.json"
            report = Path(directory) / "report.md"
            self.assertEqual(audit.main([
                "--queue-output", str(queue),
                "--inventory-output", str(inventory),
                "--report-output", str(report),
            ]), 0)
            self.assertTrue(queue.exists())
            self.assertIn("needs_review", queue.read_text(encoding="utf-8"))
        self.assertEqual(before, snapshot(), "l'audit ne doit modifier aucune donnée")


class InventoryDriftGuardTests(unittest.TestCase):
    def _patch_paths(self, directory: Path):
        return mock.patch.multiple(
            audit,
            INVENTORY_PATH=directory / "inventory.json",
            REPORT_PATH=directory / "report.md",
            QUEUE_PATH=directory / "queue.csv",
        )

    def test_check_passes_after_writing_artifacts(self):
        registry = json.loads(audit.REGISTRY.read_text(encoding="utf-8"))
        document, queue = audit.build_inventory(registry)
        with tempfile.TemporaryDirectory() as directory:
            with self._patch_paths(Path(directory)):
                audit.write_artifacts(document, queue)
                self.assertEqual(audit.artifacts_are_current(document, queue), [])
                self.assertEqual(audit.main(["--check"]), 0)

    def test_check_detects_stale_inventory(self):
        registry = json.loads(audit.REGISTRY.read_text(encoding="utf-8"))
        document, queue = audit.build_inventory(registry)
        with tempfile.TemporaryDirectory() as directory:
            with self._patch_paths(Path(directory)):
                audit.write_artifacts(document, queue)
                (Path(directory) / "inventory.json").write_text("{}\n", encoding="utf-8")
                self.assertEqual(audit.artifacts_are_current(document, queue),
                                 ["%s/inventory.json" % directory])

    def test_committed_artifacts_match_the_sources(self):
        registry = json.loads(audit.REGISTRY.read_text(encoding="utf-8"))
        document, queue = audit.build_inventory(registry)
        self.assertEqual(
            audit.artifacts_are_current(document, queue), [],
            "reports/english-*.{json,md} et reports/english-review-queue.csv doivent être régénérés",
        )


if __name__ == "__main__":
    unittest.main()
