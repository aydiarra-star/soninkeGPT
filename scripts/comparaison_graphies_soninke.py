#!/usr/bin/env python3
"""Rapproche des graphies soninké anciennes ou dialectales du lexique du projet.

Ces clés servent uniquement à *proposer* des rapprochements : deux formes de même
clé ne sont pas déclarées identiques, et rien n'est fusionné ni corrigé. La clé
stricte du projet (`cle`, dans `import_extraction_sans_doublons.py`) reste la
référence pour les doublons.

Correspondances entre parlers retenues (f/h, x/q, r/l en début de mot, ns/nc) :
Guide d'écriture de la langue soninké, SIL Mali, 2020, § 1.5 ; faits de langue
cités, aucun texte repris.
"""
from __future__ import annotations

import csv
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
LEXIQUE = RACINE / "data/source/lexique-soninke-fr-base.csv"
LOT_DECEMBRE = RACINE / "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json"

MOTS_VIDES = {
    "des", "les", "une", "qui", "que", "avec", "pour", "dans", "sur", "par", "petit",
    "petite", "grand", "grande", "etre", "faire", "quelqu", "chose", "plus", "non",
    "sans", "son", "ses", "aux", "est", "pas", "tout", "toute", "quelque", "sorte",
    "espece", "personne", "avoir", "mettre", "donner", "prendre", "genre", "type",
    "partie", "du", "de", "la", "le", "se", "un", "ce", "cette", "etc", "nom", "action",
}


def sans_accents(texte: str) -> str:
    """Retire les accents mais garde ñ, ŋ et ɲ ; ç devient s, comme dans l'usage ancien."""
    texte = texte.lower().replace("ç", "s").replace("œ", "oe").replace("ɲ", "ñ")
    decompose = unicodedata.normalize("NFD", texte)
    garde = (c for c in decompose if not unicodedata.combining(c) or c == "\u0303")
    return unicodedata.normalize("NFC", "".join(garde))


def moderniser_1887(forme: str) -> str:
    """Propose une lecture en lettres actuelles d'une graphie française du XIXe siècle."""
    s = sans_accents(forme.replace("’", "'").replace("ï", "y"))
    s = s.replace("kh", "x").replace("ou", "u")
    s = re.sub(r"gn(?=[aeiou])", "ñ", s)
    s = s.replace("ngh", "ŋ")
    s = re.sub(r"ndi(?=[aou])", "nj", s)
    s = re.sub(r"dj|di(?=[aou])", "j", s)
    s = re.sub(r"tch|ti(?=[aou])", "c", s)
    s = re.sub(r"ni(?=[aou])", "ñ", s)
    s = re.sub(r"gu(?=[ei])", "g", s)
    s = re.sub(r"(^|(?<=[aeou ]))i(?=[aeou])", "y", s)
    s = re.sub(r"^u(?=[aei])", "w", s)
    s = re.sub(r"(?<=[aeo])u(?=[aei])", "w", s)
    return s


def moderniser_koelle(forme: str) -> str:
    """Lecture en lettres actuelles de la notation de Koelle (1854)."""
    s = forme.replace("dṣ", "j").replace("ṛ", "x").replace("ḥ", "x").replace("n·", "ŋ").replace("ṣ", "s")
    return sans_accents(s).replace("·", "")


def cle_lache(forme: str) -> str:
    """Clé de rapprochement : neutralise longueur, gémination et écarts dialectaux connus."""
    s = sans_accents(forme)
    s = re.sub(r"[\s'’\-./]", "", s)
    s = re.sub(r"\d+$", "", s)
    s = s.replace("q", "x").replace("kh", "x")
    s = re.sub(r"[ŋñ]", "n", s).replace("ng", "n").replace("ny", "n")
    s = re.sub(r"m(?=[pb])", "n", s)
    s = re.sub(r"nm|mm", "m", s)
    s = re.sub(r"n(?:c|t?s|t?ch)", "ns", s)
    s = s.replace("nf", "np")
    s = re.sub(r"(.)\1+", r"\1", s)
    s = re.sub(r"(?<=[^aeiou])i(?=[ae])", "iy", s)
    s = re.sub(r"^h", "f", s)
    s = re.sub(r"^r", "l", s)
    return re.sub(r"^yi", "i", s)


def cles_possibles(forme: str) -> list[str]:
    """Clé lâche, puis la même sans l'article -n ni les finales nominales -yé, -ndé."""
    k = cle_lache(forme)
    sorties = [k]
    if len(k) > 3 and k.endswith("n"):
        sorties.append(k[:-1])
    for finale in ("ye", "nde"):
        if k.endswith(finale) and len(k) - len(finale) >= 2:
            base = k[: -len(finale)]
            sorties.append(base)
    return sorties


def mots_francais(texte: str) -> set[str]:
    """Mots porteurs de sens d'une glose, ramenés à une forme sans marque de pluriel."""
    t = sans_accents(texte).replace("ñ", "gn")
    sortie = set()
    for mot in re.findall(r"[a-z]{2,}", t):
        if mot in MOTS_VIDES:
            continue
        sortie.add(re.sub(r"(?<=[a-z]{3})(?:x|s)$", "", mot))
    return sortie


class Lexique:
    """Index des formes connues du projet, lexique principal et lots en attente."""

    def __init__(self) -> None:
        self.entrees = [r for r in csv.DictReader(LEXIQUE.open(encoding="utf-8", newline=""), delimiter=";") if r.get("id")]
        self.par_cle: dict[str, list[dict]] = defaultdict(list)
        self.par_racine: dict[str, list[dict]] = defaultdict(list)
        self.par_mot: dict[str, list[dict]] = defaultdict(list)
        for entree in self.entrees:
            formes = [entree["soninke"], *re.split(r"[;,]", entree.get("variantes") or "")]
            vues = set()
            for forme in formes:
                for k in cles_possibles(forme.strip()) if forme.strip() else []:
                    if k and k not in vues:
                        vues.add(k)
                        self.par_cle[k].append(entree)
                        if len(k) > 3 and k[-1] in "aeiou":
                            self.par_racine[k[:-1]].append(entree)
            for mot in mots_francais(entree.get("francais", "")):
                self.par_mot[mot].append(entree)
        self.en_attente = self._formes_en_attente()

    @staticmethod
    def _formes_en_attente() -> dict[str, list[dict]]:
        """Formes présentes ailleurs dans le projet : homonymes validés, lots en attente, lot du 2026-12-22."""
        index: dict[str, list[dict]] = defaultdict(list)
        chemins = sorted((RACINE / "data/candidates").glob("*.csv")) + sorted((RACINE / "data/source").glob("*.csv"))
        for chemin in chemins:
            if chemin == LEXIQUE:
                continue
            with chemin.open(encoding="utf-8-sig", newline="") as fh:
                entete = fh.readline()
                fh.seek(0)
                separateur = ";" if entete.count(";") > entete.count(",") else ","
                for ligne in csv.DictReader(fh, delimiter=separateur):
                    forme = next((ligne[c] for c in ("soninke", "lemme_corrige", "lemme", "text") if ligne.get(c)), "")
                    if forme:
                        index[cle_lache(forme)].append({
                            "fichier": chemin.name,
                            "id": ligne.get("candidate_id") or ligne.get("id") or "",
                            "soninke": forme,
                            "francais": (ligne.get("francais") or ligne.get("traduction_fr_confirmee") or "")[:120],
                        })
        for rubrique, contenu in json.loads(LOT_DECEMBRE.read_text(encoding="utf-8")).items():
            for i, fiche in enumerate(contenu if isinstance(contenu, list) else []):
                index[cle_lache(fiche["soninke"])].append({
                    "fichier": LOT_DECEMBRE.name, "id": f"{rubrique}[{i}]",
                    "soninke": fiche["soninke"], "francais": (fiche.get("french") or "")[:120],
                })
        return index

    def comparer(self, forme: str, francais: str) -> dict:
        """Classe une forme par rapport au lexique. Le résultat est une proposition."""
        sens = mots_francais(francais)

        def partage(liste: list[dict]) -> list[dict]:
            return [e for e in liste if sens & mots_francais(e.get("francais", "") + " " + (e.get("definition") or ""))]

        trouves: list[dict] = []
        for k in cles_possibles(forme):
            trouves += [e for e in self.par_cle.get(k, []) if e not in trouves]
        k = cle_lache(forme)
        proches = [e for e in self.par_racine.get(k[:-1], []) if e not in trouves] if len(k) > 3 and k[-1] in "aeiou" else []
        # Seules les fiches de même sens sont signalées : la même suite de lettres peut être un homonyme.
        en_attente = [f for f in self.en_attente.get(k, []) if not sens or sens & mots_francais(f["francais"])][:3]
        if trouves and sens and partage(trouves):
            return {"statut": "forme_et_sens_connus", "entrees": partage(trouves), "en_attente": en_attente}
        if proches and sens and partage(proches):
            return {"statut": "variante_finale_meme_sens", "entrees": partage(proches), "en_attente": en_attente}
        if trouves:
            return {"statut": "forme_connue_autre_glose" if sens else "forme_connue_sens_non_donne", "entrees": trouves, "en_attente": en_attente}
        if proches:
            return {"statut": "forme_proche_autre_glose" if sens else "forme_proche_sens_non_donne", "entrees": proches, "en_attente": en_attente}
        connus = [e for m in sorted(sens) for e in self.par_mot.get(m, [])]
        return {"statut": "absent", "entrees": [], "sens_deja_couvert": bool(connus), "en_attente": en_attente}
