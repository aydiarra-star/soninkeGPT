import csv
import json
import unicodedata
import unittest
from pathlib import Path

FORMS = {
    "cúcúhú",
    "gúrúmú",
    "gúrúsú",
    "kásáhó",
    "kókkóhí",
    "kólóncé",
    "kólóncó",
    "kórósí",
    "léhétó",
    "lénmáanó",
    "márásó",
    "mínáaxó",
    "náxáhà",
    "náxándá",
    "náxálí",
    "nóxólí",
    "ñáláxú",
    "qáxásó",
    "qííríndí",
    "qórótí",
    "qúntúrú",
    "ságárá",
    "ságáré",
    "ságátá",
    "séxétó",
    "téhétó",
    "télénnó",
    "tólónqó",
    "tórómí",
    "gàccê",
}

class TestValidatedLexiconQuarantine(unittest.TestCase):
    def test_user_confirmed_forms_are_not_active_until_rights_and_independent_review(self):
        path = Path("data/source/lexique-soninke-fr-base.csv")
        with path.open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        active_forms = {row["soninke"] for row in rows}
        for form in FORMS:
            self.assertNotIn(form, active_forms, f"{form} must remain quarantined")
        self.assertEqual(len(FORMS), 30)


class TestConversationLexicalRecoveryRegistry(unittest.TestCase):
    def test_recovered_user_corrections_and_homonym_safeguards_are_documented(self):
        registry = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md")
        text = registry.read_text(encoding="utf-8")
        for form in (
            "xoso", "xude", "dugunoxo", "bante", "benti", "bentu",
            "bala", "bara", "balaaxu", "tooxe", "tooxinte nia ni",
            "Ni xutu jara", "xoso1", "xoso2",
        ):
            self.assertIn(form, text)
        self.assertIn("sans fusionner les deux homonymes", text)
        self.assertIn("Xoso`", text)
        self.assertIn("valide_par_referent_linguistique", text)
        self.assertIn("199 WAVs validés", text)
        self.assertIn("200 audios confirmés au total", text)
        self.assertIn("appât pour pêcher les poissons", text)

    def test_repetitive_and_compound_forms_are_kept_without_guessed_meanings(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        for form in (
            "kutu kutu", "kutukutunde", "kutu-kutu", "wuruwuruye",
            "wuru-wuru", "sanqi-sanqi", "koota wo koota",
            "sere wo sere", "debe wo debe", "do no", "doono",
            "ga nta", "ganta", "ma nta", "manta",
            "yige raxe", "yigeraxe",
        ):
            self.assertIn(form, text)
        self.assertNotIn("| morceler |", text)
        self.assertNotIn("| courir très vite", text)

    def test_fishing_terms_and_documentary_fish_names_are_preserved(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        for form in ("Crène", "gorin puncce", "dibininoxo", "sawta",
                     "botoxa", "fanŋe", "xaaru", "bologan xoore",
                     "balde", "wandoone", "xuude", "bandanŋe"):
            self.assertIn(form, text)
        self.assertIn("Heterotis niloticus", text)
        self.assertIn("Brycinus leuciscus", text)
        self.assertIn("toponyme rapporté", text)

    def test_botanical_body_and_hydrology_lists_are_recovered(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        for form in ("gellé", "khamé", "kide", "nete", "sexenne",
                     "gowé", "gawé", "yíttè", "yíttírénmè", "dárè",
                     "ñìimê", "kórómè", "hùugê", "sókkè",
                     "tóxò", "jànmû", "yàxàrê", "yúgò",
                     "sèrê", "lémínè", "yàqqê", "kìinê",
                     "sàaxê", "hàabê", "yáaxè", "Súgò",
                     "kiye", "xaso", "qaso", "ñugu ji", "jin buru",
                     "ŋaame", "ŋaami", "ŋaamindi", "alimansoco",
                     "kaawa", "kaawandi", "kaawaye", "ji-n-batte",
                     "ji-n-kalle", "gede", "fara", "xomi"):
            self.assertIn(form, text)
        self.assertIn("Monique Chastanet", text)
        self.assertIn("ORSTOM/IRD (1984)", text)

    def test_tonal_pairs_and_textile_comparatives_keep_their_unvalidated_status(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        for form in ("qáwá", "qáwà", "kárá", "kàrá",
                     "Kotolle", "Hariire", "Geese", "Meselle", "Xemeccu",
                     "Fendeli", "Kufune", "Belifata", "Wuno", "ñuno",
                     "Doroke", "Doroka-xoore", "Kamisoolu", "gèesê",
                     "hàllê", "kòtóllè", "mèséllè", "gàrâ",
                     "gàrâ", "líhí", "lúusá", "yirhame", "tama",
                     "bakha khoulé", "bakha biné", "bula", "yiraame"):
            self.assertIn(form, text)
        self.assertIn("non validé à Bakel", text)

    def test_lot3_25_audio_items_are_user_validated_separately_from_lexical_glosses(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        self.assertIn("Je valide les 25", text)
        self.assertIn("validation des **25 enregistrements audio**", text)
        self.assertIn("Ne pas interpréter cette validation audio comme une validation indépendante des gloses lexicales", text)
        self.assertIn("audio-review-lot-03-25.csv", text)
        for form in ("barati", "baratinte", "baratibare", "baraxate",
                     "baraxato", "baraxatonde", "bare", "barigon",
                     "bariki", "basa", "basalle", "bataaxe", "batalla",
                     "bati", "batikanxoore", "batise", "batiye",
                     "battaana", "battamaxe", "battara",
                     "battaranlenme", "battaransere", "allanbatte",
                     "batula", "batundo"):
            self.assertIn(form, text)

    def test_800_validation_and_translation_gaps_remain_visible(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        self.assertIn("800/800 lignes", text)
        self.assertIn("799 formes distinctes", text)
        self.assertIn("757 gloses anglaises", text)
        self.assertIn("PR #355 est fusionnée", text)
        self.assertIn("PR #360 signale 800 correspondances exactes forme+glose", text)
        self.assertIn("768 statuts à mettre à jour", text)
        self.assertIn("758 lignes", text)
        self.assertIn("data/review/lot27-english-translation-queue.csv", text)
        self.assertIn("Tinte", text)
        self.assertIn("aucune traduction ne doit être inventée", text)

    def test_fish_terms_and_research_dossiers_are_indexed(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        for form in ("Ñaxe", "ɲexen", "nexe", "fenin", "ñeexe", "ɲexe",
                     "bakkata", "boona", "bapore", "bapoore", "bisi", "dolla"):
            self.assertIn(form, text)
        for path in (
            "docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md",
            "docs/GROUPES-LEXICAUX-ETHNOBOTANIQUE-FAUNE-PECHE-ENCENS.md",
            "data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv",
            "data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv",
            "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json",
        ):
            self.assertTrue((Path(".") / path).is_file(), path)

    def test_xoso_month_homonym_and_lot22_200_audio_provenance(self):
        with Path("data/source/audio-lot-22-validated-queue.csv").open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        xoso_month = [row for row in rows if row["soninke"] == "Xoso"]
        self.assertEqual(len(xoso_month), 1)
        self.assertEqual(xoso_month[0]["francais"], "Mois, lune")
        self.assertEqual(xoso_month[0]["validation_status"], "valide_par_referent_linguistique")

        manifest = json.loads(Path("data/voice-validation-lots.json").read_text(encoding="utf-8"))
        lot22 = next(row for row in manifest if row.get("queue") == "data/source/audio-lot-22-validated-queue.csv")
        self.assertIn("Xoso", lot22["words"])
        self.assertEqual(lot22["file_count"], 199)
        self.assertEqual(lot22["excluded_queue_entries"], ["ra"])

        report = json.loads(Path("data/reports/lot-22-audio-integration-2026-12-25.json").read_text(encoding="utf-8"))
        self.assertEqual(report["imported"], 200)
        self.assertEqual(report["sha256_unique"], 200)
        self.assertEqual(report["supplemental_queue_entries"][0]["text"], "ra")
        self.assertEqual(report["supplemental_queue_entries"][0]["queue"], "data/source/audio-lot-23-single-audio-queue.csv")

        homonyms = Path("data/source/lexique-homonymes-valides-2026-10-25.csv").read_text(encoding="utf-8")
        self.assertIn("xoso1 [verbe]: vaincre", homonyms)
        self.assertIn("xoso2 [verbe]: casser, briser, vaincre", homonyms)
        self.assertIn("xoso3 [nom]: mois, lune", homonyms)
        self.assertIn("SNK-HOM-LY-2026-0381", homonyms)
        self.assertIn("sens casser/briser confirmé par référent", homonyms)
        self.assertIn("Xoso = « mois, lune » (lot 22)", homonyms)

    def test_lot27_800_validated_rows_preserve_799_forms_and_special_cases(self):
        path = Path("data/review/lot27-candidates-800-validation-queue.csv")
        with path.open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        self.assertEqual(len(rows), 800)
        normalize = lambda value: unicodedata.normalize("NFC", str(value or "")).strip().casefold()
        self.assertEqual(len({normalize(row["soninke"]) for row in rows}), 799)
        self.assertTrue(all(row["review_status"] == "validated_by_referent" for row in rows))

        maro = [row for row in rows if normalize(row["soninke"]) == "maro"]
        self.assertEqual(len(maro), 1)
        self.assertEqual(maro[0]["francais"], "riz")
        self.assertIn("pas mano", maro[0]["decision_referent"])

        nambi = [row for row in rows if normalize(row["soninke"]) == "ñambi"]
        self.assertEqual({row["francais"] for row in nambi}, {"igname", "manioc"})

        tinte = [row for row in rows if normalize(row["soninke"]) == "tinte"]
        self.assertEqual(len(tinte), 1)
        self.assertEqual(tinte[0]["francais"], "")
        self.assertEqual(tinte[0]["review_status"], "validated_by_referent")
        self.assertIn("glose_francaise_manquante", tinte[0]["review_flags"])

        audio_queue = Path("data/source/audio-lot-27-validated-queue.csv")
        with audio_queue.open(encoding="utf-8-sig", newline="") as handle:
            audio_rows = list(csv.DictReader(handle, delimiter=";"))
        self.assertEqual(len(audio_rows), 800)
        self.assertEqual(len({normalize(row["soninke"]) for row in audio_rows}), 799)
        self.assertNotIn("audio_path", audio_rows[0], "A lexical queue is not proof that audio files have been generated or validated")

    def test_collection_prompts_are_not_mislabeled_as_soninke_words(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        self.assertIn("0 formulation soninkée validée", text)
        self.assertIn("prompts français", text)

    def test_direct_user_confirmations_are_integrated_without_merging_homonyms(self):
        with Path("data/source/lexique-soninke-fr-base.csv").open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle, delimiter=";"))
        by_id = {row["id"]: row for row in rows}

        expected = {
            "SNK-RES-0448": ("xude", "ver (sens général)", "worm (general sense)"),
            "SNK-RES-0449": ("dugunoxo", "ver de terre utilisé comme appât pour pêcher les poissons", "earthworm used as fishing bait"),
            "SNK-RES-0450": ("bante", "absent", "absent"),
            "SNK-RES-0451": ("bala", "refuser", "refuse"),
            "SNK-RES-0452": ("balaaxu", "refus", "refusal"),
            "SNK-RES-0453": ("Ni xutu jara", "je me venge", "I take revenge; I avenge myself"),
        }
        for entry_id, (form, french, english) in expected.items():
            row = by_id[entry_id]
            self.assertEqual(row["soninke"], form)
            self.assertEqual(row["francais"], french)
            self.assertEqual(row["english"], english)
            self.assertIn("valide_par_referent", row["statut"])

        self.assertEqual(by_id["SNK-RES-0451"]["variantes"], "bara")
        self.assertIn("valide_par_referent", by_id["SNK-LEX-0093"]["statut"])
        self.assertIn("bala", by_id["SNK-LEX-0093"]["variantes"])
        self.assertIn("valide_par_referent", by_id["SNK-LEX-0459"]["statut"])
        self.assertEqual(by_id["SNK-LEX-0459"]["english"], "break; snap; shatter")

        bala_senses = [row["francais"] for row in rows if row["soninke"].lower() == "bala"]
        self.assertTrue(any("être coincé" in sense for sense in bala_senses))
        self.assertIn("refuser", bala_senses)
        balaaxu_senses = [row["francais"] for row in rows if row["soninke"].lower() == "balaaxu"]
        self.assertTrue(any("absence" in sense for sense in balaaxu_senses))
        self.assertIn("refus", balaaxu_senses)
        bante_senses = [row["francais"] for row in rows if row["soninke"].lower() == "bante"]
        self.assertTrue(any("absenter" in sense for sense in bante_senses))
        self.assertIn("absent", bante_senses)

    def test_audio_validation_is_separate_from_lexical_validation(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        self.assertIn("Aucun audio du lot 27 n'est validé", text)
        self.assertIn("ne jamais remplacer un audio validé", text)

if __name__ == "__main__":
    unittest.main()
