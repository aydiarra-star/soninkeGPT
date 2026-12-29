#!/usr/bin/env python3
"""Tests de régression du vérificateur rapports/CSV (audit 7).

Modifications volontaires des CSV/rapports, puis vérification que le
vérificateur `verifier_rapports.py` **échoue** (exit != 0) dans chaque cas.
Le test restaure toujours les fichiers originaux après chaque cas.

Usage : python3 test_regression_rapports.py
"""
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CSV = "lot01_animaux_elevage_100.csv"
RP = "lot01_animaux_elevage_rapport.md"


def run_verifier():
    return subprocess.run(["python3", "verifier_rapports.py"],
                          cwd=HERE, capture_output=True, text=True)


def main():
    cases = []
    # Cas 1 : modifier un statut dans le CSV (ATTESTÉ -> CANDIDAT inversé)
    # On change un statut pour créer un écart compte.
    csv_path = os.path.join(HERE, CSV)
    rp_path = os.path.join(HERE, RP)
    orig_csv = open(csv_path, encoding="utf-8-sig").read()
    orig_rp = open(rp_path, encoding="utf-8").read()

    try:
        # Cas 1 : modifie le CSV (ajoute une ligne fantôme -> compte erroné)
        lines = orig_csv.split("\n")
        lines.append("101;Fantôme;xxx;Région;def;source;CANDIDAT À VÉRIFIER")
        open(csv_path, "w", encoding="utf-8-sig").write("\n".join(lines))
        r = run_verifier()
        cases.append(("CSV : ligne supplémentaire (compte/nombre)", r.returncode != 0))
        shutil.copy(rp_path, rp_path + ".bak")
        open(csv_path, "w", encoding="utf-8-sig").write(orig_csv)

        # Cas 2 : modifie le rapport (change un compte)
        s = orig_rp
        s = s.replace("| Formes documentées (ATTESTÉ DOCUMENTAIREMENT) | **0** |",
                      "| Formes documentées (ATTESTÉ DOCUMENTAIREMENT) | **5** |", 1)
        open(rp_path, "w", encoding="utf-8").write(s)
        r = run_verifier()
        cases.append(("RAPPORT : compte ATTESTÉ modifié", r.returncode != 0))
        open(rp_path, "w", encoding="utf-8").write(orig_rp)

        # Cas 3 : modifie un statut dans la distribution du rapport (contradiction)
        # Modifie "corpus" en "candidat" pour une forme déjà dans le CSV
        s = orig_rp
        s = s.replace("`sene` (Bœuf, corpus)", "`sene` (Bœuf, candidat)", 1)
        open(rp_path, "w", encoding="utf-8").write(s)
        r = run_verifier()
        cases.append(("RAPPORT : statut distribution contradictoire", r.returncode != 0))
        open(rp_path, "w", encoding="utf-8").write(orig_rp)

        # Cas 4 : suppression d'un CSV
        os.remove(csv_path)
        r = run_verifier()
        cases.append(("CSV : supprimé", r.returncode != 0))
        open(csv_path, "w", encoding="utf-8-sig").write(orig_csv)

        # Cas 5 : état correct -> doit PASSER
        r = run_verifier()
        cases.append(("état correct (contrôle passe)", r.returncode == 0))
    finally:
        # Restoration garantie
        open(csv_path, "w", encoding="utf-8-sig").write(orig_csv)
        open(rp_path, "w", encoding="utf-8").write(orig_rp)
        if os.path.exists(rp_path + ".bak"):
            os.remove(rp_path + ".bak")

    ok = True
    print("Tests de régression du vérificateur rapports/CSV :")
    for label, passed in cases:
        print(f"  [{'OK' if passed else 'ÉCHEC'}] {label}")
        if not passed:
            ok = False
    print()
    print("RÉGRESSION :", "OK — le vérificateur échoue sur chaque modification et passe sur l'état correct." if ok else "ÉCHEC")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
