from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md"

class LexicalRecoveryRegistryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = REGISTRY.read_text(encoding="utf-8")

    def test_user_validated_corrections_are_preserved(self):
        for form in ("xoso", "xude", "dugunoxo", "bante", "benti", "bentu",
                     "bala", "bara", "balaaxu", "tooxe", "tooxinte nia ni",
                     "Ni xutu jara"):
            self.assertIn(form, self.text)
        self.assertIn("user_validated", self.text)
        self.assertIn("se casser, se briser", self.text)
        self.assertIn("ver (sens général)", self.text)
        self.assertIn("appât pour pêcher les poissons", self.text)

    def test_xoso_homonyms_are_not_collapsed(self):
        self.assertIn("xoso1", self.text)
        self.assertIn("xoso2", self.text)
        self.assertIn("sans fusionner les deux homonymes", self.text)
        self.assertIn("Xoso`", self.text)
        self.assertIn("mois, lune", self.text)
        self.assertIn("valide_par_referent_linguistique", self.text)
        self.assertIn("199 WAVs validés", self.text)
        self.assertIn("200 audios confirmés au total", self.text)
        self.assertIn("lot 22", self.text)

    def test_repetitive_and_compound_forms_are_preserved_without_guessed_glosses(self):
        for form in ("kutu kutu", "kutukutunde", "kutu-kutu",
                     "wuruwuruye", "wuru-wuru", "sanqi-sanqi",
                     "koota wo koota", "sere wo sere", "debe wo debe",
                     "do no", "doono", "ga nta", "ganta",
                     "ma nta", "manta", "yige raxe", "yigeraxe", "mini raxe", "miniraxe"):
            self.assertIn(form, self.text)
        self.assertNotIn("| morceler |", self.text)
        self.assertNotIn("| courir très vite", self.text)

    def test_800_validation_and_missing_translation_are_explicit(self):
        self.assertIn("800/800 lignes", self.text)
        self.assertIn("799 formes distinctes", self.text)
        self.assertIn("757 gloses anglaises", self.text)
        self.assertIn("Tinte", self.text)
        self.assertIn("PR #355 est fusionnée", self.text)
        self.assertIn("PR #360 signale 800 correspondances exactes forme+glose", self.text)
        self.assertIn("768 statuts à mettre à jour", self.text)
        self.assertIn("758 lignes", self.text)
        self.assertIn("data/review/lot27-english-translation-queue.csv", self.text)
        self.assertIn("aucune traduction ne doit être inventée", self.text)

    def test_botanical_body_and_hydrology_lists_are_recovered(self):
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
            self.assertIn(form, self.text)
        self.assertIn("Monique Chastanet", self.text)
        self.assertIn("ORSTOM/IRD (1984)", self.text)

    def test_fish_forms_and_tooxe_are_distinguished(self):
        for form in ("Ñaxe", "ɲexen", "nexe", "fenin", "ñeexe", "ɲexe",
                     "bakkata", "boona", "bapore", "bapoore", "bisi", "dolla"):
            self.assertIn(form, self.text)
        self.assertIn("tooxe", self.text)
        self.assertIn("n'appartient pas au champ « poisson »", self.text)

    def test_fishing_terms_and_documentary_fish_names_are_preserved(self):
        for form in ("Crène", "gorin puncce", "dibininoxo", "sawta",
                     "botoxa", "fanŋe", "xaaru", "bologan xoore",
                     "balde", "wandoone", "xuude", "bandanŋe"):
            self.assertIn(form, self.text)
        self.assertIn("Heterotis niloticus", self.text)
        self.assertIn("Brycinus leuciscus", self.text)
        self.assertIn("toponyme rapporté", self.text)
        self.assertIn("bakkata", self.text)
        self.assertIn("boona", self.text)
        self.assertIn("dolla", self.text)

    def test_existing_research_sources_are_indexed(self):
        for path in (
            "docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md",
            "docs/GROUPES-LEXICAUX-ETHNOBOTANIQUE-FAUNE-PECHE-ENCENS.md",
            "data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv",
            "data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv",
            "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json",
        ):
            self.assertTrue((ROOT / path).is_file(), path)

    def test_collection_prompts_are_not_misclassified_as_soninke_words(self):
        self.assertIn("0 formulation soninkée validée", self.text)
        self.assertIn("prompts français", self.text)

    def test_audio_validation_remains_separate(self):
        self.assertIn("écoute explicite", self.text)
        self.assertIn("Aucun audio du lot 27 n'est validé", self.text)
        self.assertIn("ne jamais remplacer un audio validé", self.text)

if __name__ == "__main__":
    unittest.main()
