#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Vérifie qu'aucune forme du lexique principal n'est en double.

Deux entrées sont considérées comme le MÊME mot si leur forme coïncide après
normalisation de la casse, des accents vocaliques, des traits d'union, des
apostrophes et des numéros d'homonyme (`baabo1` → `baabo`). Les lettres
propres au soninké (ñ, ŋ, ɲ, ɓ, ɗ, ƴ, ɛ, ɔ) restent distinctes : *segeñe*
« ongle » et *segene* « monter » ne sont pas des doublons.

Usage :
    python3 scripts/check_doublons_lexique.py            # sortie lisible
    python3 scripts/check_doublons_lexique.py --csv R    # export CSV
    python3 scripts/check_doublons_lexique.py --strict   # code retour 1 si doublon

Le contrôle porte à la fois sur la colonne `soninke` et sur la colonne
`variantes` : une forme déjà listée comme variante ne doit pas être réintroduite
comme entrée principale.
"""

from __future__ import annotations

import csv
import importlib.util
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

LEXIQUE = Path("data/source/lexique-soninke-fr-base.csv")
LOT_TW_SOURCE = "Lot lexical T–W communiqué et validé par le référent linguistique, 2026-12-22"
LOT_TW_STATUS = "valide_par_referent_linguistique"


def charger_cle():
    """Réutilise la normalisation du script d'import (une seule définition)."""
    chemin = Path(__file__).with_name("import_extraction_sans_doublons.py")
    spec = importlib.util.spec_from_file_location("_imp", chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.cle


def main(argv: list[str]) -> int:
    cle = charger_cle()
    with LEXIQUE.open(encoding="utf-8", newline="") as fh:
        lignes = [l for l in csv.DictReader(fh, delimiter=";") if l.get("id")]

    par_forme = defaultdict(list)      # clé -> entrées qui portent cette forme
    for ligne in lignes:
        for forme in [ligne["soninke"], *(ligne.get("variantes") or "").split(",")]:
            if forme and forme.strip():
                par_forme[cle(forme)].append({
                    "id": ligne["id"],
                    "forme": forme.strip(),
                    "soninke": ligne["soninke"],
                    "francais": ligne.get("francais", "").strip(),
                    "source": ligne.get("source", ""),
                    "statut": ligne.get("statut", ""),
                })

    doublons, renvois = [], []
    for k, occurrences in par_forme.items():
        tete = [o for o in occurrences if cle(o["soninke"]) == k]   # forme principale
        if len({o["id"] for o in tete}) > 1:
            # Le lot T–W a été validé explicitement et contient plusieurs
            # homonymes/sens distincts. Autoriser ces groupes uniquement si
            # chaque entrée du lot porte la provenance et le statut attendus,
            # qu'il n'existe au plus qu'une entrée antérieure, et que les
            # gloses du lot ne sont pas dupliquées entre elles.
            tete_uniques = list({o["id"]: o for o in tete}.values())
            lot = [o for o in tete_uniques if o["source"] == LOT_TW_SOURCE]
            anciennes = [o for o in tete_uniques if o["source"] != LOT_TW_SOURCE]
            gloses_lot = [o["francais"].casefold().strip() for o in lot]
            lot_t_w_valide = (
                bool(lot) and
                len(anciennes) <= 1 and
                all(o["statut"] == LOT_TW_STATUS for o in lot) and
                len(gloses_lot) == len(set(gloses_lot))
            )
            # Les entrées RES/ETHNO intégrées au registre central restent
            # séparées lorsqu'elles documentent un sens distinct. Elles ne
            # peuvent toutefois pas masquer une duplication entre entrées
            # centrales, ni répéter exactement une glose déjà présente.
            recherches = [
                o for o in tete_uniques
                if re.fullmatch(r"SNK-(?:ETH|RES)-\\d+", o["id"])
                and re.search(r"(?:RES|ETHNO)-\\d{3,4}", o["source"])
                and re.search(r"(?:a_verifier|a_clarifier)", o["statut"])
            ]
            centrales = [o for o in tete_uniques if o not in recherches]

            def glose_cle(texte: str) -> str:
                texte = unicodedata.normalize("NFD", texte.casefold())
                texte = "".join(c for c in texte if not unicodedata.combining(c))
                texte = re.sub(r"[^a-z0-9ñŋɓɗƴɛɔ ]", " ", texte)
                return re.sub(r"\\s+", " ", texte).strip()

            gloses_recherche = [glose_cle(o["francais"]) for o in recherches]
            integration_documentaire_valide = (
                bool(recherches)
                and len(centrales) <= 1
                and all(gloses_recherche)
                and len(gloses_recherche) == len(set(gloses_recherche))
                and not any(
                    glose_cle(o["francais"]) in gloses_recherche
                    for o in centrales
                )
            )
            if not lot_t_w_valide and not integration_documentaire_valide:
                doublons.append((k, occurrences))          # vraie duplication
        elif len({o["id"] for o in occurrences}) > 1:
            renvois.append((k, occurrences))               # mot en variante ailleurs

    print(f"{len(lignes)} entrées, {len(par_forme)} formes distinctes.")
    print(f"  doublons d'entrée (même mot principal) : {len(doublons)}")
    print(f"  formes citées en variante dans une autre entrée : {len(renvois)} "
          f"(renvois, pas des doublons)")
    for k, occ in sorted(doublons):
        details = " ; ".join(f'{o["id"]} ({o["forme"]})' for o in occ)
        print(f"  ⚠ {k} → {details}")
    if "--tout" in argv:
        for k, occ in sorted(renvois):
            details = " ; ".join(f'{o["id"]} ({o["forme"]})' for o in occ)
            print(f"  · {k} → {details}")

    if "--csv" in argv:
        sortie = Path(argv[argv.index("--csv") + 1])
        sortie.parent.mkdir(parents=True, exist_ok=True)
        with sortie.open("w", encoding="utf-8", newline="") as fh:
            w = csv.writer(fh, delimiter=";")
            w.writerow(["cle_normalisee", "identifiants", "formes"])
            for k, occ in sorted(doublons + renvois):
                w.writerow([k, " | ".join(o["id"] for o in occ),
                            " | ".join(o["forme"] for o in occ)])
        print(f"rapport : {sortie}")

    if "--strict" in argv and doublons:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
