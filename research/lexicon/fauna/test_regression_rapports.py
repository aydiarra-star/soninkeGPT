#!/usr/bin/env python3
"""Tests de régression du vérificateur bidirectionnel rapports/CSV."""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CSV = os.path.join(HERE, "lot01_animaux_elevage_100.csv")
REPORT = os.path.join(HERE, "lot01_animaux_elevage_rapport.md")


def run_verifier():
    return subprocess.run([sys.executable, "verifier_rapports.py"],
                          cwd=HERE, capture_output=True, text=True)


def replace_section5(report, old, new):
    start = report.index("## 5.")
    end = report.find("\n## ", start + 1)
    if end < 0:
        end = len(report)
    part = report[start:end]
    if old not in part:
        raise AssertionError("Texte de test introuvable dans la section 5")
    return report[:start] + part.replace(old, new, 1) + report[end:]


def main():
    with open(CSV, encoding="utf-8-sig") as f:
        original_csv = f.read()
    with open(REPORT, encoding="utf-8") as f:
        original_report = f.read()
    cases = []
    try:
        with open(CSV, "w", encoding="utf-8-sig") as f:
            f.write(original_csv + "\n101;Fantôme;fantome;test;test;test;CANDIDAT À VÉRIFIER")
        cases.append(("CSV avec ligne supplémentaire", run_verifier().returncode != 0))

        with open(CSV, "w", encoding="utf-8-sig") as f:
            f.write(original_csv)
        changed = original_report.replace(
            "| Nouveaux candidats (CANDIDAT À VÉRIFIER) | **30** |",
            "| Nouveaux candidats (CANDIDAT À VÉRIFIER) | **31** |", 1
        )
        with open(REPORT, "w", encoding="utf-8") as f:
            f.write(changed)
        cases.append(("compte du rapport modifié", run_verifier().returncode != 0))

        old = "\x60sene\x60 (Bœuf, corpus)"
        changed = replace_section5(original_report, old, "\x60sene\x60 (Bœuf, candidat)")
        with open(REPORT, "w", encoding="utf-8") as f:
            f.write(changed)
        cases.append(("statut contradictoire", run_verifier().returncode != 0))

        changed = replace_section5(original_report, old, "")
        with open(REPORT, "w", encoding="utf-8") as f:
            f.write(changed)
        cases.append(("notion CSV omise du rapport", run_verifier().returncode != 0))

        changed = original_report.replace(
            "\n## 6.", "\n- Test : \x60forme-fantôme\x60 (Notion inventée, candidat)\n\n## 6.", 1
        )
        with open(REPORT, "w", encoding="utf-8") as f:
            f.write(changed)
        cases.append(("notion fantôme ajoutée au rapport", run_verifier().returncode != 0))

        with open(REPORT, "w", encoding="utf-8") as f:
            f.write(original_report)
        cases.append(("état correct", run_verifier().returncode == 0))
    finally:
        with open(CSV, "w", encoding="utf-8-sig") as f:
            f.write(original_csv)
        with open(REPORT, "w", encoding="utf-8") as f:
            f.write(original_report)

    for label, passed in cases:
        print(f"[{'OK' if passed else 'ÉCHEC'}] {label}")
    if not all(passed for _, passed in cases):
        print("TESTS DE RÉGRESSION : ÉCHEC")
        return 1
    print("TESTS DE RÉGRESSION : OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
