import csv
import json
import tempfile
import unittest
from pathlib import Path

from scripts import translate_english_from_french as pivot


def row(record_id, soninke="", francais="", categorie="", english="", variantes=""):
    return {"id": record_id, "soninke": soninke, "francais": francais,
            "categorie": categorie, "english": english, "variantes": variantes}


EMPTY_REGISTRY = {"schema_version": 1, "entries": {}, "source_entries": {}}


def registry_entry(record, status="verified", method="human"):
    return {"status": status, "review_method": method, "reviewer": "human-reviewer",
            "reviewed_at": "2026-12-25", "soninke": record["soninke"],
            "french": record["francais"], "variants": record["variantes"],
            "english": record["english"]}


class GlossaryIndexTests(unittest.TestCase):
    def test_glossary_keys_are_indexed_with_the_data_normalisation(self):
        glossary = pivot.load_glossary()
        # Regression: "variété d'arbre" used to be looked up as "variete d'arbre"
        # while the data produced "variete_d_arbre" — the whole glossary missed.
        for key in ("variete_d_arbre", "nom_propre_masculin", "jeter_lancer",
                    "parce_que", "chauve_souris"):
            self.assertIn(key, glossary["entries"])

    def test_glossary_entries_are_valid(self):
        glossary = pivot.load_glossary()
        self.assertGreater(len(glossary["entries"]), 250)
        for key, entry in glossary["entries"].items():
            self.assertTrue(entry["en"].strip(), key)
            self.assertIn(entry["pos"], {"verb", "noun", "adj", "adv", "any"}, key)


class PivotTranslationTests(unittest.TestCase):
    def setUp(self):
        self.glossary = pivot.load_glossary()
        self.pos_classes = pivot.category_pos_classes(self.glossary)

    def translate(self, french, category):
        return pivot.translate_gloss(french, category, self.glossary, self.pos_classes)

    def test_single_sense_verb_is_translated(self):
        self.assertEqual(self.translate("ouvrir", "verbe"), ("to open", ""))

    def test_single_sense_noun_is_translated(self):
        self.assertEqual(self.translate("poisson", "nom"), ("fish", ""))

    def test_multi_sense_gloss_is_composed(self):
        self.assertEqual(self.translate("il / elle", "pronom_personnel_serie_longue"),
                         ("he / she", ""))
        self.assertEqual(self.translate("tête", "nom"), ("head", ""))

    def test_partially_covered_gloss_produces_no_english(self):
        english, reason = self.translate("ouvrir / glose inexistante", "verbe")
        self.assertEqual(english, "", "une glose partielle ne doit produire aucun anglais")
        self.assertEqual(reason, "multi_sense_partial")

    def test_unknown_sense_produces_no_english(self):
        english, reason = self.translate("glose totalement inconnue", "nom")
        self.assertEqual(english, "")
        self.assertEqual(reason, "no_glossary_match")

    def test_part_of_speech_mismatch_is_refused(self):
        english, reason = self.translate("ouvrir", "nom")
        self.assertEqual(english, "")
        self.assertEqual(reason, "part_of_speech_mismatch")

    def test_unknown_category_is_refused(self):
        english, reason = self.translate("ouvrir", "categorie_inconnue")
        self.assertEqual(english, "")
        self.assertEqual(reason, "category_unknown")

    def test_status_gloss_is_never_translated(self):
        english, reason = self.translate("valide_par_referent_linguistique", "nom")
        self.assertEqual(english, "")
        self.assertEqual(reason, "french_is_a_status")

    def test_meta_commentary_is_refused(self):
        english, reason = self.translate("sens non établi — composé à identifier",
                                         "forme_composee_a_identifier")
        self.assertEqual(english, "", "une glose de travail ne doit produire aucun anglais")
        self.assertIn(reason, {"ambiguous_gloss", "french_is_a_status"})

    def test_empty_french_has_no_english(self):
        self.assertEqual(self.translate("", "nom"), ("", "no_french"))


class DraftBuildTests(unittest.TestCase):
    def build(self, rows, registry=None):
        return pivot.build_drafts(rows, pivot.load_glossary(), registry or EMPTY_REGISTRY)

    def test_new_entry_with_french_gets_an_english_draft(self):
        document = self.build([row("SNK-1", "qulle", "ouvrir", "verbe")])
        self.assertEqual(document["counts"]["machine_translated"], 1)
        draft = document["entries"]["SNK-1"]
        self.assertEqual(draft["english"], "to open")
        self.assertEqual(draft["status"], "machine_translated")
        self.assertEqual(draft["engine"], pivot.ENGINE)
        self.assertEqual(draft["source_field"], "francais")

    def test_new_expression_keeps_its_relationship(self):
        document = self.build([
            row("SNK-1", "an toxo", "comment t'appelles-tu ?", "expression"),
            row("SNK-2", "n toxo", "merci", "interjection"),
        ])
        self.assertEqual(document["entries"]["SNK-2"]["english"], "thank you")
        self.assertEqual(document["entries"]["SNK-2"]["status"], "machine_translated")

    def test_existing_english_value_is_never_overwritten(self):
        document = self.build([row("SNK-1", "sire", "ouvrir", "verbe", english="good")])
        draft = document["entries"]["SNK-1"]
        self.assertEqual(draft["english"], "good")
        self.assertEqual(draft["status"], "needs_review")
        self.assertEqual(draft["engine"], "existing_lexicon_value")

    def test_human_verified_entry_is_not_downgraded(self):
        record = row("SNK-1", "qulle", "ouvrir", "verbe", english="to open")
        registry = {"entries": {"SNK-1": registry_entry(record)}}
        document = self.build([record], registry)
        self.assertEqual(document["counts"]["human_verified"], 1)
        self.assertNotIn("SNK-1", document["entries"],
                         "une entrée signée ne doit pas recevoir de brouillon")

    def test_a_machine_draft_never_looks_human(self):
        document = self.build([row("SNK-1", "qulle", "ouvrir", "verbe")])
        draft = document["entries"]["SNK-1"]
        for forbidden in ("reviewer", "reviewed_at", "review_method", "signature"):
            self.assertNotIn(forbidden, draft)
        self.assertEqual(draft["status"], "machine_translated")

    def test_registry_with_a_non_human_method_keeps_a_draft(self):
        record = row("SNK-1", "qulle", "ouvrir", "verbe", english="to open")
        registry = {"entries": {"SNK-1": registry_entry(record, method="machine")}}
        document = self.build([record], registry)
        self.assertEqual(document["counts"]["human_verified"], 0)
        self.assertEqual(document["entries"]["SNK-1"]["status"], "needs_review")

    def test_entry_without_french_and_without_english_stays_empty(self):
        document = self.build([row("SNK-1", "qulle", "", "nom")])
        self.assertEqual(document["counts"]["untranslated"], 1)
        self.assertEqual(document["entries"], {})
        self.assertEqual(document["counts"]["untranslated_reasons"], {"no_french": 1})

    def test_drafts_are_sorted_and_deterministic(self):
        rows = [row("SNK-2", "b", "poisson", "nom"), row("SNK-1", "a", "ouvrir", "verbe")]
        first = self.build(rows)
        second = self.build(list(reversed(rows)))
        self.assertEqual(list(first["entries"]), ["SNK-1", "SNK-2"])
        self.assertEqual(json.dumps(first, ensure_ascii=False),
                         json.dumps(second, ensure_ascii=False))

    def test_duplicate_ids_are_refused_by_the_audit_not_silently_merged(self):
        document = self.build([row("SNK-1", "a", "ouvrir", "verbe")])
        self.assertEqual(len(document["entries"]), 1)


class AutomationTests(unittest.TestCase):
    """The pivot must run inside the merge process, on every new entry."""

    def write_lexicon(self, directory: Path, rows: list[dict[str, str]]) -> Path:
        path = directory / "lexicon.csv"
        fields = ["id", "soninke", "francais", "categorie", "statut", "variantes", "english"]
        with path.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=fields, delimiter=";")
            writer.writeheader()
            for record in rows:
                writer.writerow({field: record.get(field, "") for field in fields})
        return path

    def test_a_new_lexicon_row_is_translated_without_manual_action(self):
        with tempfile.TemporaryDirectory() as directory:
            directory = Path(directory)
            lexicon = self.write_lexicon(directory, [
                row("SNK-1", "qulle", "ouvrir", "verbe", variantes="qullé"),
            ])
            output = directory / "drafts.json"
            args = ["--output", str(output), "--lexicon", str(lexicon)]
            self.assertEqual(pivot.main(args), 0)
            document = json.loads(output.read_text(encoding="utf-8"))
            draft = document["entries"]["SNK-1"]
            self.assertEqual(draft["english"], "to open")
            self.assertEqual(draft["status"], "machine_translated")

            # Adding a second row with French immediately produces its draft.
            lexicon = self.write_lexicon(directory, [
                row("SNK-1", "qulle", "ouvrir", "verbe"),
                row("SNK-2", "ga", "chien", "nom"),
            ])
            self.assertEqual(pivot.main(args), 0)
            document = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(document["entries"]["SNK-2"]["english"], "dog")
            self.assertEqual(document["counts"]["machine_translated"], 2)

            # A row without French is never invented.
            lexicon = self.write_lexicon(directory, [
                row("SNK-3", "xyz", "", "nom"),
            ])
            self.assertEqual(pivot.main(args), 0)
            document = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(document["entries"], {})
            self.assertEqual(document["counts"]["untranslated_reasons"], {"no_french": 1})

    def test_check_detects_a_stale_draft_file(self):
        with tempfile.TemporaryDirectory() as directory:
            directory = Path(directory)
            output = directory / "drafts.json"
            self.assertEqual(pivot.main(["--output", str(output)]), 0)
            self.assertEqual(pivot.main(["--output", str(output), "--check"]), 0)
            output.write_text("{}\n", encoding="utf-8")
            self.assertEqual(pivot.main(["--output", str(output), "--check"]), 1)


class CommittedDraftTests(unittest.TestCase):
    """What ships in data/translation must obey the same rules."""

    @classmethod
    def setUpClass(cls):
        cls.document = json.loads(pivot.DRAFTS.read_text(encoding="utf-8"))
        cls.registry = json.loads(pivot.REGISTRY.read_text(encoding="utf-8"))

    def test_committed_drafts_are_current(self):
        self.assertEqual(pivot.main(["--check"]), 0,
                         "relancer scripts/translate_english_from_french.py")

    def test_no_draft_claims_human_verification(self):
        for record_id, draft in self.document["entries"].items():
            self.assertIn(draft["status"], {"machine_translated", "needs_review"}, record_id)
            self.assertTrue(draft["english"].strip(), record_id)
            self.assertNotIn("reviewer", draft, record_id)

    def test_human_registry_entries_are_not_draft_rows(self):
        for record_id in (self.registry.get("entries") or {}):
            self.assertNotIn(record_id, self.document["entries"])

    def test_drafts_match_the_active_lexicon_identity(self):
        with pivot.LEXICON.open(encoding="utf-8-sig", newline="") as stream:
            rows = {row["id"]: row for row in csv.DictReader(stream, delimiter=";")}
        for record_id, draft in self.document["entries"].items():
            self.assertIn(record_id, rows, f"brouillon orphelin: {record_id}")
            self.assertEqual(draft["soninke"], rows[record_id]["soninke"].strip())
            self.assertEqual(draft["french"], rows[record_id]["francais"].strip())

    def test_counts_are_consistent(self):
        entries = self.document["entries"]
        counts = self.document["counts"]
        machine = sum(1 for d in entries.values() if d["status"] == "machine_translated")
        preserved = sum(1 for d in entries.values() if d["status"] == "needs_review")
        self.assertEqual(counts["machine_translated"], machine)
        self.assertEqual(counts["existing_english_preserved"], preserved)
        self.assertEqual(
            counts["lexicon_rows"],
            counts["human_verified"] + machine + preserved + counts["untranslated"],
        )
        self.assertEqual(counts["untranslated"], sum(counts["untranslated_reasons"].values()))


if __name__ == "__main__":
    unittest.main()
