#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Audite les répétitions, homonymes et renvois du lexique sans détruire les sources.

Une répétition identique (même forme principale et même glose normalisée) est
signalée comme répétition archivistique non bloquante : les lignes d'origine
restent intactes pour préserver leur provenance. Une même forme avec des
gloses différentes est classée comme homonymie et conservée.

Le mode --strict échoue uniquement sur les anomalies structurelles (identifiant
absent/dupliqué ou forme principale absente), jamais sur une répétition
archivistique ni sur un homonyme documenté.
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


def charger_cle():
    """Réutilise la clé lexicale du script d'import pour rester cohérent."""
    chemin = Path(__file__).with_name("import_extraction_sans_doublons.py")
    spec = importlib.util.spec_from_file_location("_imp", chemin)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Impossible de charger la normalisation : {chemin}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.cle


def normaliser_glose(texte: str) -> str:
    """Normalise uniquement pour comparer les gloses, sans modifier la source."""
    texte = unicodedata.normalize("NFD", str(texte or "").casefold())
    caracteres = []
    for caractere in texte:
        if unicodedata.combining(caractere):
            continue
        caracteres.append(caractere if caractere.isalnum() else " ")
    return re.sub(r"\s+", " ", "".join(caracteres)).strip()


def auditer(lignes, cle):
    par_forme = defaultdict(list)
    anomalies = []
    ids = set()
    for numero, ligne in enumerate(lignes, start=2):
        identifiant = (ligne.get("id") or "").strip()
        forme_principale = (ligne.get("soninke") or "").strip()
        if not identifiant:
            anomalies.append(f"ligne {numero}: identifiant absent")
        elif identifiant in ids:
            anomalies.append(f"ligne {numero}: identifiant dupliqué {identifiant}")
        else:
            ids.add(identifiant)
        if not forme_principale:
            anomalies.append(f"ligne {numero}: forme principale absente")
            continue
        for forme in [forme_principale, *(ligne.get("variantes") or "").split(",")]:
            if forme and forme.strip():
                par_forme[cle(forme)].append((identifiant, forme.strip(), forme_principale, ligne))

    repetitions, homonymes, renvois = [], [], []
    for cle_forme, occurrences in par_forme.items():
        tetes = [item for item in occurrences if cle(item[2]) == cle_forme]
        ids_tetes = {item[0] for item in tetes if item[0]}
        if len(ids_tetes) > 1:
            gloses = {normaliser_glose(item[3].get("francais", "")) for item in tetes}
            if len(gloses) == 1:
                repetitions.append((cle_forme, occurrences))
            else:
                homonymes.append((cle_forme, occurrences))
        elif len({item[0] for item in occurrences if item[0]}) > 1:
            renvois.append((cle_forme, occurrences))
    return repetitions, homonymes, renvois, anomalies


def main(argv: list[str]) -> int:
    cle = charger_cle()
    with LEXIQUE.open(encoding="utf-8", newline="") as fichier:
        lignes = list(csv.DictReader(fichier, delimiter=";"))

    repetitions, homonymes, renvois, anomalies = auditer(lignes, cle)
    print(f"{len(lignes)} entrées analysées.")
    print(f"  répétitions identiques conservées dans les sources : {len(repetitions)} (avertissement non bloquant)")
    print(f"  homonymes conservés (même forme, gloses distinctes) : {len(homonymes)}")
    print(f"  formes citées en variante dans une autre entrée : {len(renvois)} (renvois)")
    print(f"  anomalies structurelles : {len(anomalies)}")
    for anomalie in anomalies:
        print(f"  ERREUR : {anomalie}")
    for cle_forme, occurrences in sorted(repetitions):
        details = " ; ".join(f"{identifiant} ({forme})" for identifiant, forme, _, _ in occurrences)
        print(f"  ⚠ {cle_forme} → {details} (répétition archivée)")
    if "--tout" in argv:
        for cle_forme, occurrences in sorted(homonymes):
            details = " ; ".join(f"{identifiant} ({forme})" for identifiant, forme, _, _ in occurrences)
            print(f"  ≈ {cle_forme} → {details} (homonymes conservés)")
        for cle_forme, occurrences in sorted(renvois):
            details = " ; ".join(f"{identifiant} ({forme})" for identifiant, forme, _, _ in occurrences)
            print(f"  · {cle_forme} → {details}")
    if "--csv" in argv:
        index = argv.index("--csv")
        if index + 1 >= len(argv):
            print("ERREUR : --csv exige un chemin de sortie.", file=sys.stderr)
            return 2
        sortie = Path(argv[index + 1])
        sortie.parent.mkdir(parents=True, exist_ok=True)
        with sortie.open("w", encoding="utf-8", newline="") as fichier:
            writer = csv.writer(fichier, delimiter=";")
            writer.writerow(["type", "cle_normalisee", "identifiants", "formes", "gloses"])
            for type_audit, groupes in (
                ("repetition_identique", repetitions),
                ("homonyme", homonymes),
                ("renvoi", renvois),
            ):
                for cle_forme, occurrences in sorted(groupes):
                    writer.writerow([
                        type_audit,
                        cle_forme,
                        " | ".join(item[0] for item in occurrences),
                        " | ".join(item[1] for item in occurrences),
                        " | ".join(item[3].get("francais", "") for item in occurrences),
                    ])
        print(f"rapport : {sortie}")
    return 1 if "--strict" in argv and anomalies else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
