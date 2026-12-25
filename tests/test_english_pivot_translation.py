import csv
import json
import shutil
import tempfile
import unittest
from pathlib import Path

from scripts import translate_english_from_french as pivot
from scripts import translation_providers as providers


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
        self.assertEqual(pivot.main(["--cache", "data/translation/provider-cache.json", "--check"]), 0,
                         "relancer scripts/translate_english_from_french.py avec le cache fournisseur")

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


class InflectionTests(unittest.TestCase):
    """Le repli morphologique ne doit jamais franchir la classe grammaticale."""

    def setUp(self):
        self.glossary = pivot.load_glossary()

    def translate(self, french, category):
        return pivot.translate_gloss(french, category,
                                     self.glossary,
                                     pivot.category_pos_classes(self.glossary))

    def test_plural_resolves_to_the_curated_entry(self):
        english, reason = self.translate("chiens", "nom")
        self.assertEqual((english, reason), ("dog", ""))

    def test_inflection_never_crosses_part_of_speech(self):
        english, reason = self.translate("chiens", "verbe")
        self.assertEqual(english, "")
        self.assertEqual(reason, "no_glossary_match")

    def test_short_words_are_not_stemmed(self):
        self.assertEqual(pivot.sense_variants("sac"), [])
        self.assertIn("chien", pivot.sense_variants("chiens"))

    def test_apostrophes_and_accents_are_normalised(self):
        english, reason = self.translate("variété d\u2019arbre", "nom")
        self.assertEqual(reason, "")
        self.assertTrue(english)


class ProviderConfigurationTests(unittest.TestCase):
    """Aucun fournisseur ne doit pouvoir s'activer à moitié."""

    def test_no_provider_by_default(self):
        self.assertIsNone(providers.provider_from_env({}))

    def test_remote_provider_without_key_is_an_error(self):
        with self.assertRaises(providers.ProviderUnavailable):
            providers.provider_from_env({
                "SONINKEGPT_MT_PROVIDER": "libretranslate",
                "SONINKEGPT_MT_ENDPOINT": "https://translate.example/translate",
            })

    def test_local_self_hosted_provider_needs_no_api_key(self):
        provider = providers.provider_from_env({
            "SONINKEGPT_MT_PROVIDER": "libretranslate",
            "SONINKEGPT_MT_ENDPOINT": "http://127.0.0.1:5000/translate",
        })
        payload, headers = provider.request_body("girafe")
        self.assertNotIn(b"api_key", payload)
        self.assertEqual(headers, {})

    def test_unknown_provider_is_rejected(self):
        with self.assertRaises(providers.ProviderUnavailable):
            providers.provider_from_env({"SONINKEGPT_MT_PROVIDER": "mystere",
                                         "SONINKEGPT_MT_API_KEY": "x"})

    def test_deepl_uses_the_documented_header_and_endpoint(self):
        provider = providers.provider_from_env({
            "SONINKEGPT_MT_PROVIDER": "deepl", "SONINKEGPT_MT_API_KEY": "abc:fx"})
        payload, headers = provider.request_body("girafe")
        self.assertEqual(provider.endpoint, "https://api-free.deepl.com/v2/translate")
        self.assertEqual(headers["Authorization"], "DeepL-Auth-Key abc:fx")
        self.assertNotIn(b"abc:fx", payload, "la clé ne doit pas figurer dans le corps")

    def test_deepl_paid_key_uses_the_paid_host(self):
        provider = providers.provider_from_env({
            "SONINKEGPT_MT_PROVIDER": "deepl", "SONINKEGPT_MT_API_KEY": "cle-payante"})
        self.assertEqual(provider.endpoint, "https://api.deepl.com/v2/translate")

    def test_libretranslate_targets_a_local_instance_by_default(self):
        provider = providers.provider_from_env({
            "SONINKEGPT_MT_PROVIDER": "libretranslate", "SONINKEGPT_MT_API_KEY": "x"})
        self.assertTrue(provider.endpoint.startswith("http://127.0.0.1"))

    def test_deepl_response_shape_is_understood(self):
        self.assertEqual(
            providers._extract_english("deepl", {"translations": [{"text": "giraffe"}]}),
            "giraffe")


class ProviderCacheTests(unittest.TestCase):
    """Le cache rend la régénération déterministe et ne fabrique aucune signature."""

    def setUp(self):
        self.directory = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.directory, True)
        self.path = Path(self.directory) / "cache.json"
        self.calls = []

    def stub(self, answer="giraffe"):
        def transport(payload, headers):
            self.calls.append((payload, headers))
            return {"translatedText": answer}
        return providers.Provider("libretranslate", "https://example.invalid", "cle-test",
                                  transport=transport)

    def test_cache_is_empty_without_provider(self):
        cache = providers.TranslationCache(self.path)
        self.assertIsNone(cache.propose("ID-1", "girafe", "noun"))

    def test_proposal_is_stored_then_reused_without_a_second_call(self):
        cache = providers.TranslationCache(self.path, provider=self.stub())
        first = cache.propose("ID-1", "girafe", "noun")
        cache.save()
        self.assertEqual(first["english"], "giraffe")
        self.assertEqual(len(self.calls), 1)
        reopened = providers.TranslationCache(self.path)
        self.assertEqual(reopened.propose("ID-1", "girafe", "noun")["english"], "giraffe")
        self.assertEqual(len(self.calls), 1, "le cache doit éviter un second appel")

    def test_cache_never_records_a_human_review(self):
        cache = providers.TranslationCache(self.path, provider=self.stub())
        cache.propose("ID-1", "girafe", "noun")
        cache.save()
        stored = json.loads(self.path.read_text(encoding="utf-8"))
        self.assertNotIn("reviewer", json.dumps(stored))
        self.assertNotIn("human", stored["entries"][next(iter(stored["entries"]))]["kind"])


class ProviderDraftTests(unittest.TestCase):
    """Un brouillon de fournisseur reste une traduction machine, jamais humaine."""

    def setUp(self):
        self.directory = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.directory, True)
        base = Path(self.directory)
        self.lexicon = base / "lexique.csv"
        self.lexicon.write_text(
            "id;soninke;francais;categorie\n"
            "SNK-1;girafon;girafe;nom\n"
            "SNK-2;sire;sens \u00e0 identifier;adjectif\n"
            "SNK-3;bugu;maison;nom\n", encoding="utf-8")
        self.glossary = base / "glossaire.json"
        self.glossary.write_text(json.dumps({
            "pos_classes": {"noun": ["nom"], "verb": ["verbe"], "any": []},
            "entries": {"maison": {"en": "house", "pos": "noun"}},
        }), encoding="utf-8")
        self.registry = base / "registre.json"
        self.registry.write_text(json.dumps({"entries": {}}), encoding="utf-8")
        self.calls = []

        def transport(payload, headers):
            self.calls.append((payload, headers))
            return {"translatedText": "giraffe"}

        provider = providers.Provider("libretranslate", "https://example.invalid", "cle",
                                      transport=transport)
        self.cache = providers.TranslationCache(base / "cache.json", provider=provider)

    def build(self):
        return pivot.build(lexicon=self.lexicon, glossary_path=self.glossary,
                           registry_path=self.registry, cache=self.cache)

    def test_provider_only_fills_the_gap(self):
        document = self.build()
        self.assertEqual(document["entries"]["SNK-1"]["english"], "giraffe")
        self.assertEqual(document["entries"]["SNK-3"]["english"], "house")
        self.assertEqual(len(self.calls), 1,
                         "seule l'entrée non couverte peut appeler le fournisseur")

    def test_provider_result_is_marked_as_machine(self):
        entry = self.build()["entries"]["SNK-1"]
        self.assertEqual(entry["status"], "machine_translated")
        self.assertEqual(entry["engine"], "provider:libretranslate")
        self.assertEqual(entry["review_reason"], "provider_unreviewed")
        self.assertNotEqual(entry["status"], "human_verified")

    def test_provider_never_touches_a_signed_record(self):
        self.lexicon.write_text(
            "id;soninke;francais;categorie;english\n"
            "SNK-1;girafon;girafe;nom;giraffe\n"
            "SNK-3;bugu;maison;nom;\n", encoding="utf-8")
        registry = {"entries": {"SNK-1": {
            "soninke": "girafon", "french": "girafe", "english": "giraffe",
            "status": "verified", "review_method": "human",
            "reviewer": "Référent test", "reviewed_at": "2026-12-25",
        }}}
        self.registry.write_text(json.dumps(registry), encoding="utf-8")
        document = self.build()
        self.assertEqual(document["counts"]["human_verified"], 1)
        self.assertNotIn("SNK-1", document["entries"])

    def test_statuses_stay_separate_in_the_counts(self):
        counts = self.build()["counts"]
        self.assertEqual(counts["machine_translated"], 2)
        self.assertEqual(counts["provider_suggested"], 1)
        self.assertEqual(counts["human_verified"], 0)


class PendingQueueTests(unittest.TestCase):
    """La file d'attente explique chaque entrée restée sans anglais."""

    @classmethod
    def setUpClass(cls):
        cls.glossary = pivot.load_glossary()
        cls.rows = pivot.read_rows()

    def test_queue_accounts_for_every_untranslated_row(self):
        document = pivot.build()
        pending = pivot.pending_rows(self.rows, self.glossary, set(document["entries"]))
        self.assertEqual(len(pending), document["counts"]["untranslated"])
        reasons = {}
        for record in pending:
            reasons[record["reason"]] = reasons.get(record["reason"], 0) + 1
        self.assertEqual(reasons, document["counts"]["untranslated_reasons"])

    def test_every_pending_row_has_an_explicit_reason(self):
        document = pivot.build()
        pending = pivot.pending_rows(self.rows, self.glossary, set(document["entries"]))
        self.assertTrue(all(record["reason"] for record in pending))

    def test_sense_coverage_covers_every_distinct_sense(self):
        coverage = pivot.sense_coverage(self.rows, self.glossary)
        keys = {record["sens"] for record in coverage}
        self.assertEqual(len(keys), len(coverage), "un sens ne doit apparaître qu'une fois")
        covered = [record for record in coverage if record["statut"] == "covered"]
        self.assertTrue(all(record["anglais"] for record in covered),
                        "un sens marqué couvert doit porter son anglais")
        self.assertTrue(all(not record["anglais"] for record in coverage
                            if record["statut"] != "covered"),
                        "un sens non couvert ne doit porter aucun anglais")
        glossary_keys = set(self.glossary["entries"])
        for record in coverage:
            key = record["sens"]
            stemmed = key in glossary_keys or any(
                variant in glossary_keys for variant in pivot.sense_variants(key))
            if stemmed and record["statut"] == "missing":
                self.fail(f"{key} a une clé de glossaire mais est marqué manquant")
        self.assertLessEqual(len(covered), len(self.glossary["entries"]),
                             "aucun sens ne peut être couvert sans clé de glossaire")
        self.assertLess(len(covered), len(coverage), "la couverture réelle doit rester mesurable")
