#!/usr/bin/env python3
"""Vérification bidirectionnelle des distributions des rapports par rapport aux CSV."""
import csv
import os
import re
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
LOTS = [
    ("LOT 1", "lot01_animaux_elevage_100.csv", "lot01_animaux_elevage_rapport.md"),
    ("LOT 2", "lot02_insectes_100.csv", "lot02_insectes_rapport.md"),
    ("LOT 3", "lot03_oiseaux_100.csv", "lot03_oiseaux_rapport.md"),
]
STATUSES = [
    "ATTESTÉ DOCUMENTAIREMENT", "CANDIDAT À VÉRIFIER",
    "DÉJÀ PRÉSENT DANS LE CORPUS", "À CONFIRMER AU GAJAAGA",
    "VARIANTE RÉGIONALE", "NON RÉSOLU",
]
SHORT_TO_FULL = {
    "attesté": "ATTESTÉ DOCUMENTAIREMENT",
    "candidat": "CANDIDAT À VÉRIFIER",
    "corpus": "DÉJÀ PRÉSENT DANS LE CORPUS",
    "à confirmer": "À CONFIRMER AU GAJAAGA",
    "variété régionale": "VARIANTE RÉGIONALE",
    "non résolu": "NON RÉSOLU",
}


def section(report, number):
    match = re.search(
        rf"^## {number}\..*?(?=^## \d+\.|\Z)",
        report, flags=re.MULTILINE | re.DOTALL
    )
    return match.group(0) if match else ""


def read_csv(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f, delimiter=";"))


def parse_comptes(report):
    """Lire les comptes uniquement dans la section 4."""
    text = section(report, 4)
    counts = {}
    for status in STATUSES:
        matches = re.findall(
            r"\|[^|]*" + re.escape(status) + r"[^|]*\|\s*\**(\d+)\**\s*\|",
            text
        )
        if matches:
            counts[status] = int(matches[0])
    return counts


def parse_distribution(report):
    """Retourner un multiensemble (forme, français, statut) de la section 5."""
    text = section(report, 5)
    found = Counter()
    pattern = re.compile(
        r"\x60([^\x60]+)\x60\s*\((.*?),\s*(attesté|candidat|corpus|à confirmer|"
        r"variété régionale|non résolu)\)"
    )
    for line in text.splitlines():
        for match in pattern.finditer(line):
            form = match.group(1).strip()
            french = match.group(2).strip()
            status = SHORT_TO_FULL[match.group(3).strip()]
            found[(form, french, status)] += 1
    return found


def main():
    errors = []
    for lot, csv_name, report_name in LOTS:
        csv_path = os.path.join(HERE, csv_name)
        report_path = os.path.join(HERE, report_name)
        if not os.path.isfile(csv_path):
            errors.append(f"[{lot}] CSV absent : {csv_name}")
            continue
        if not os.path.isfile(report_path):
            errors.append(f"[{lot}] rapport absent : {report_name}")
            continue

        rows = read_csv(csv_path)
        with open(report_path, encoding="utf-8") as f:
            report = f.read()

        if len(rows) != 100:
            errors.append(f"[{lot}] {len(rows)} lignes CSV au lieu de 100")
        ids = [row.get("N°", "") for row in rows]
        if len(ids) != len(set(ids)):
            errors.append(f"[{lot}] numéros de notion dupliqués")
        if set(ids) != {str(n) for n in range(1, 101)}:
            errors.append(f"[{lot}] numéros attendus 1 à 100 non respectés")

        counts = Counter(row.get("Statut", "") for row in rows)
        unknown = set(counts) - set(STATUSES)
        if unknown:
            errors.append(f"[{lot}] statuts CSV inconnus : {sorted(unknown)}")

        report_counts = parse_comptes(report)
        for status in STATUSES:
            expected = counts.get(status, 0)
            actual = report_counts.get(status)
            if actual is None:
                errors.append(f"[{lot}] compte absent du rapport : {status}")
            elif actual != expected:
                errors.append(f"[{lot}] compte {status} : CSV={expected}, rapport={actual}")

        expected_distribution = Counter(
            (row.get("Soninke", "").strip(),
             row.get("Français", "").strip(),
             row.get("Statut", "").strip())
            for row in rows
            if row.get("Soninke", "").strip() not in ("", "—")
        )
        actual_distribution = parse_distribution(report)

        for item, missing_count in (expected_distribution - actual_distribution).items():
            errors.append(
                f"[{lot}] notion absente de la distribution : "
                f"{item[0]} / {item[1]} / {item[2]} (manquante {missing_count} fois)"
            )
        for item, extra_count in (actual_distribution - expected_distribution).items():
            errors.append(
                f"[{lot}] notion supplémentaire ou statut erroné dans la distribution : "
                f"{item[0]} / {item[1]} / {item[2]} (en trop {extra_count} fois)"
            )

        if "État final (audit 7" not in report or "Historique (supersédé" not in report:
            errors.append(f"[{lot}] séparation état final / historique absente")

        lot_errors = [e for e in errors if e.startswith(f"[{lot}]")]
        print(f"[{lot}] {'ÉCHEC' if lot_errors else 'OK'} — "
              f"100 notions, attesté={counts.get(STATUSES[0], 0)}, "
              f"candidat={counts.get(STATUSES[1], 0)}")

    if errors:
        print("\nVÉRIFICATION RAPPORTS/CSV : ÉCHEC")
        for error in errors:
            print(" - " + error)
        return 1
    print("\nVÉRIFICATION RAPPORTS/CSV : OK — comptes et distributions exacts dans les deux sens.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
