import csv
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
        self.assertIn("Xoso` = « mois, lune »", text)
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

    def test_lot3_25_forms_are_user_validated_separately_from_audio(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        self.assertIn("Je valide les 25", text)
        self.assertIn("validation lexicale utilisateur", text)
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
        self.assertIn("PR #360 signale 757 gloses anglaises", text)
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

    def test_collection_prompts_are_not_mislabeled_as_soninke_words(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        self.assertIn("0 formulation soninkée validée", text)
        self.assertIn("prompts français", text)

    def test_audio_validation_is_separate_from_lexical_validation(self):
        text = Path("docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md").read_text(encoding="utf-8")
        self.assertIn("Aucun audio du lot 27 n'est validé", text)
        self.assertIn("ne jamais remplacer un audio validé", text)
