#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Contrôle les doublons de sens sans confondre les sens distincts.

Une duplication est signalée seulement si une même forme principale possède
plusieurs entrées avec la même glose normalisée. Les entrées portant la même
forme mais des gloses différentes sont conservées et signalées séparément :
ce contrôle ne les étiquette pas automatiquement comme homonymes.

Les variantes sont également inspectées pour repérer les renvois vers une
forme déjà portée par une autre entrée.

Usage :
    python3 scripts/check_doublons_lexique.py            # sortie lisible
    python3 scripts/check_doublons_lexique.py --csv R    # export CSV
    python3 scripts/check_doublons_lexique.py --strict   # code retour 1 si même sens dupliqué
    python3 scripts/check_doublons_lexique.py --tout     # détail des gloses multiples et renvois
"""

from __future__ import annotations

import csv
import importlib.util
import sys
from collections import defaultdict
from pathlib import Path

LEXIQUE = Path("data/source/lexique-soninke-fr-base.csv")


def charger_normalisation():
    """Réutilise les normalisations du script d'import."""
    chemin = Path(__file__).with_name("import_extraction_sans_doublons.py")
    spec = importlib.util.spec_from_file_location("_imp", chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.cle, module.normaliser_glose


def analyser(lignes, cle, normaliser_glose):
    """Retourne doublons de sens, formes à gloses multiples et renvois."""
    par_forme = defaultdict(list)
    for ligne in lignes:
        formes = [ligne.get("soninke", ""), *(ligne.get("variantes") or "").split(",")]
        for forme in formes:
            if forme and forme.strip():
                par_forme[cle(forme)].append((
                    ligne.get("id", ""),
                    forme.strip(),
                    ligne.get("soninke", ""),
                    ligne.get("francais", ""),
                ))

    doublons, gloses_multiples, renvois = [], [], []
    for key, occurrences in par_forme.items():
        principales = [o for o in occurrences if cle(o[2]) == key]
        par_sens = defaultdict(list)
        for occurrence in principales:
            par_sens[normaliser_glose(occurrence[3])].append(occurrence)

        for glose, memes_sens in par_sens.items():
            if len({o[0] for o in memes_sens}) > 1:
                doublons.append((key, glose, memes_sens))

        senses_renseignes = {
            normaliser_glose(o[3]) for o in principales
            if normaliser_glose(o[3])
        }
        if len({o[0] for o in principales}) > 1 and len(senses_renseignes) > 1:
            gloses_multiples.append((key, principales))
        elif len({o[0] for o in occurrences}) > 1 and len({o[0] for o in principales}) <= 1:
            renvois.append((key, occurrences))

    return doublons, gloses_multiples, renvois


def main(argv: list[str]) -> int:
    cle, normaliser_glose = charger_normalisation()
    with LEXIQUE.open(encoding="utf-8", newline="") as stream:
        lignes = [row for row in csv.DictReader(stream, delimiter=";") if row.get("id")]

    doublons, gloses_multiples, renvois = analyser(lignes, cle, normaliser_glose)

    print(f"{len(lignes)} entrées.")
    print(f"  doublons d'entrée (même forme principale et même glose) : {len(doublons)}")
    print(f"  formes avec plusieurs gloses distinctes, conservées séparément : {len(gloses_multiples)}")
    print(f"  formes citées en variante dans une autre entrée : {len(renvois)} (renvois, pas des doublons)")

    for key, glose, occurrences in sorted(doublons):
        details = " ; ".join(f"{row[0]} ({row[1]})" for row in occurrences)
        print(f"  ⚠ {key} / {glose or '[glose absente]'} → {details}")

    if "--tout" in argv:
        for key, occurrences in sorted(gloses_multiples):
            details = " ; ".join(
                f"{row[0]} ({row[1]} → {row[3] or '[glose absente]'})"
                for row in occurrences
            )
            print(f"  · gloses distinctes à préserver : {key} → {details}")
        for key, occurrences in sorted(renvois):
            details = " ; ".join(f"{row[0]} ({row[1]})" for row in occurrences)
            print(f"  · renvoi de variante : {key} → {details}")

    if "--csv" in argv:
        output = Path(argv[argv.index("--csv") + 1])
        output.parent.mkdir(parents=True, exist_ok=True)
        with output.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream, delimiter=";")
            writer.writerow(["cle_normalisee", "glose", "identifiants", "formes"])
            for key, glose, occurrences in sorted(doublons):
                writer.writerow([
                    key, glose, " | ".join(o[0] for o in occurrences),
                    " | ".join(o[1] for o in occurrences),
                ])
        print(f"rapport : {output}")

    if "--strict" in argv and doublons:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
