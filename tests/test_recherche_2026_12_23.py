"""Contrôles des lots candidats de la recherche du 2026-12-23."""
import csv
import hashlib
import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
BASE = RACINE / "data/candidates/recherche-2026-12-23"
sys.path.insert(0, str(RACINE / "scripts"))

from check_doublons_lexique import charger_cle  # noqa: E402
from comparaison_graphies_soninke import cle_lache, moderniser_1887, moderniser_koelle, mots_francais  # noqa: E402

CHAMPS = {
    "candidate_id", "soninke", "francais", "anglais", "categorie_proposee", "forme_normalisee_proposee",
    "origine_normalisation", "source_id", "source_reference", "source_url", "source_type", "licence",
    "license_status", "attribution", "parler", "confiance", "validation_status", "audio_status", "rapprochement", "notes",
}
CHAMPS_PAR_LOT = {
    "lot-a": {"definition", "exemple", "synonymes", "antonymes", "variantes", "prononciation", "attestations"},
    "lot-b1": {"sens_litteral", "sens_figure", "situation", "exemple"},
    "lot-b2": {"sens_litteral", "sens_figure", "situation", "exemple"},
    "lot-c": {"traduction_litterale", "sens", "morale", "usage", "variantes", "region"},
    "lot-d": {"reponse", "reponse_francais", "explication", "indices", "variantes"},
    "lot-e": {"situation", "nature", "questions", "reponses_alternatives", "tours"},
    "lot-f": {"personnages", "resume", "morale", "origine_morale", "vocabulaire", "expressions", "pages", "langue_du_texte"},
    "lot-g": {"rubrique"},
    "lot-h": {"forme_du_lexique", "nature_ecart", "annee_attestation"},
}


def lire(chemin):
    return [json.loads(l) for l in chemin.read_text(encoding="utf-8").splitlines() if l.strip()]


def lire_csv(chemin):
    with (RACINE / chemin).open(encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh, delimiter=";"))


class RechercheTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifeste = json.loads((BASE / "manifeste.json").read_text(encoding="utf-8"))
        cls.lots = {p.stem: lire(p) for p in sorted((BASE / "lots").glob("*.jsonl"))}
        cls.entrees = [e for lot in cls.lots.values() for e in lot]
        cls.lexique = lire_csv("data/source/lexique-soninke-fr-base.csv")

    def test_aucun_csv_lisible_par_la_generation_vocale(self):
        # generate_voice.py lit tout CSV sous data/ ; voice-memory.yml se déclenche sur data/candidates/**/*.csv.
        self.assertEqual([], list(BASE.rglob("*.csv")))

    def test_manifeste_et_fichiers_concordent(self):
        self.assertEqual({f"lots/{n}.jsonl" for n in self.lots}, {l["fichier"] for l in self.manifeste["lots"]})
        for lot in self.manifeste["lots"]:
            contenu = (BASE / lot["fichier"]).read_bytes()
            self.assertEqual(lot["sha256"], hashlib.sha256(contenu).hexdigest(), lot["fichier"])
            self.assertEqual(lot["entrees"], len(contenu.decode().splitlines()), lot["fichier"])
        self.assertEqual(self.manifeste["total_entrees"], len(self.entrees))
        for nom, empreinte in self.manifeste["transcriptions"].items():
            self.assertEqual(empreinte, hashlib.sha256((BASE / "transcriptions" / nom).read_bytes()).hexdigest(), nom)

    def test_lots_reproductibles(self):
        r = subprocess.run([sys.executable, "scripts/construire_lots_recherche_2026_12_23.py", "--verifier"], cwd=RACINE, capture_output=True, text=True)
        self.assertEqual(0, r.returncode, r.stdout + r.stderr)

    def test_schema(self):
        ids = [e["candidate_id"] for e in self.entrees]
        self.assertEqual(len(ids), len(set(ids)))
        for nom, lot in self.lots.items():
            attendus = CHAMPS | next((v for k, v in CHAMPS_PAR_LOT.items() if nom.startswith(k)), set())
            for e in lot:
                self.assertLessEqual(attendus, set(e), f"{nom} {e['candidate_id']}")
                self.assertRegex(e["candidate_id"], r"^RECH23-[A-H]\d?-\d{3}$")
                self.assertIn(e["confiance"], {"haute", "moyenne", "basse"})
                self.assertIn(e["license_status"], {"domaine_public", "licence_ouverte", "partage_a_l_identique", "rights_to_verify"})
                self.assertTrue(e["soninke"] or e["categorie_proposee"] == "conte_traditionnel_francais_seul", e["candidate_id"])

    def test_rien_n_est_presente_comme_valide(self):
        for e in self.entrees:
            self.assertEqual("a_verifier", e["validation_status"], e["candidate_id"])
            self.assertEqual("aucun", e["audio_status"], e["candidate_id"])

    def test_sources_inscrites_au_registre(self):
        registre = {l["source_id"] for l in lire_csv("data/source/registre-provenance-licences.csv")}
        self.assertLessEqual({e["source_id"] for e in self.entrees}, registre)
        self.assertTrue(all(e["source_reference"] and e["source_url"].startswith("http") and e["attribution"] for e in self.entrees))

    def test_forme_d_origine_retrouvee_dans_le_releve(self):
        releves = "\n".join(p.read_text(encoding="utf-8") for p in sorted((BASE / "transcriptions").iterdir()))
        releves = releves.replace("\\\"", "\"")
        for e in self.entrees:
            if e["soninke"]:
                self.assertIn(e["soninke"], releves, e["candidate_id"])
            for tour in e.get("tours", []):
                self.assertIn(tour["soninke"], releves, e["candidate_id"])

    def test_aucun_contenu_a_licence_bloquee(self):
        for e in self.entrees:
            self.assertNotRegex(e["licence"], r"(?i)\bNC\b|\bND\b", e["candidate_id"])
            self.assertNotRegex(e["source_url"].lower(), r"mayoiga|mauricorpus|asawan|sil-mali", e["candidate_id"])
        for ligne in (BASE / "transcriptions/bloom-livres-cc-by.txt").read_text(encoding="utf-8").splitlines():
            if ligne.startswith("@"):
                self.assertIn("CC BY 4.0", ligne)
                self.assertNotRegex(ligne, r"BY-NC|BY-SA|BY-ND")

    def test_pas_de_doublon_interne(self):
        for nom, lot in self.lots.items():
            vus = [(e["source_id"], e["source_reference"], e["soninke"], e["francais"]) for e in lot]
            self.assertEqual(len(vus), len(set(vus)), nom)

    def test_mots_deja_connus_absents_des_lots(self):
        cle = charger_cle()
        connus = {}
        autres = lire_csv("data/source/lexique-homonymes-valides-2026-10-25.csv") + lire_csv("data/candidates/document-2026-12-18.csv")
        for l in self.lexique + autres:
            connus.setdefault(cle(l["soninke"]), set()).update(mots_francais(l["francais"]))
        for nom in ("lot-a1-mots-recoupes", "lot-a2-mots-modernes", "lot-a3-mots-anciens"):
            for e in self.lots[nom]:
                for forme in filter(None, (e["soninke"], e["forme_normalisee_proposee"])):
                    self.assertFalse(connus.get(cle(forme), set()) & mots_francais(e["francais"]), e["candidate_id"])

    def test_mots_recoupes_ont_deux_sources(self):
        for e in self.lots["lot-a1-mots-recoupes"]:
            self.assertGreaterEqual(len({a["source_id"] for a in e["attestations"]}), 2, e["candidate_id"])

    def test_proverbes_et_devinettes_renvoient_a_une_fiche_existante(self):
        fiches = {l["id"] for l in lire_csv("data/candidates/document-2026-12-18.csv")}
        for nom in ("lot-c-proverbes-complements", "lot-d-devinettes-complements"):
            for e in self.lots[nom]:
                self.assertIn(e["rapprochement"]["fiche_en_attente"], fiches)
                self.assertEqual("rights_to_verify", e["license_status"])

    def test_traductions_absentes_ou_decalees_signalees(self):
        for e in self.lots["lot-a2-mots-modernes"]:
            if not e["francais"]:
                self.assertTrue(e["anglais"] or "Sens à établir" in e["notes"], e["candidate_id"])
        for e in self.lots["lot-f-contes"]:
            for page in e["pages"]:
                if "fr_decale" in page["remarque"]:
                    self.assertEqual("", page["francais"], e["candidate_id"])

    def test_separation_des_donnees_validees(self):
        self.assertFalse([l["id"] for l in self.lexique if l["id"].startswith("RECH23-")])
        self.assertNotIn("recherche-2026-12-23", (RACINE / "app.js").read_text(encoding="utf-8"))

    def test_cles_de_rapprochement(self):
        for ancien, actuel in (("Khasso", "xaso"), ("Iougo", "yugo"), ("Khoumbané", "xunbane"), ("Tampillé", "tanpille"), ("Guidé", "gide")):
            self.assertEqual(cle_lache(actuel), cle_lache(moderniser_1887(ancien)), ancien)
        self.assertEqual(cle_lache("naxato"), cle_lache(moderniser_koelle("náṛāto")))
        self.assertEqual(cle_lache("fare"), cle_lache("hàrê"))
        self.assertNotEqual(cle_lache("kitte"), cle_lache("xitte"))


if __name__ == "__main__":
    unittest.main()
