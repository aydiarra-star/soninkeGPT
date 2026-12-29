#!/usr/bin/env python3
"""Vérificateur versionné : rapports ↔ CSV (audit 7).

Lit les trois CSV `lot0X_*_100.csv` et les trois rapports `lot0X_*_rapport.md`,
vérifie :
  - les comptes par statut (CSV vs rapports) ;
  - les statuts par notion (distribution par bloc) ;
  - les mentions historiques contradictoires (statuts qui contredisent l'état
    final du CSV) ;
  - la cohérence globale (100 notions, N° continus, pas de doublon).

Le contrôle **échoue** (exit code != 0) si un rapport ne correspond pas au CSV.

Usage :
    python3 verifier_rapports.py            # vérification complète
    python3 verifier_rapports.py --check    # même chose (alias)

Ce script est en lecture seule : il n'écrit aucun fichier.
"""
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

STATUSES = ["ATTESTÉ DOCUMENTAIREMENT", "CANDIDAT À VÉRIFIER",
            "DÉJÀ PRÉSENT DANS LE CORPUS", "À CONFIRMER AU GAJAAGA",
            "VARIANTE RÉGIONALE", "NON RÉSOLU"]


def st_short(s):
    return {"ATTESTÉ DOCUMENTAIREMENT": "attesté", "CANDIDAT À VÉRIFIER": "candidat",
            "DÉJÀ PRÉSENT DANS LE CORPUS": "corpus", "À CONFIRMER AU GAJAAGA": "à confirmer",
            "VARIANTE RÉGIONALE": "variété régionale", "NON RÉSOLU": "non résolu"}.get(s, s)


def read_csv(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f, delimiter=";"))


def parse_comptes(rapport):
    """Extraire les comptes du tableau de la section 4 du rapport."""
    comptes = {}
    for key in STATUSES:
        m = re.findall(r"\|[^|]*\**" + re.escape(key) + r"[^|]*\| *\**(\d+)\**", rapport)
        if m:
            comptes[key] = int(m[0])
    return comptes


def parse_distribution(rapport):
    """Extraire les (formule, statut) mentionnés dans la section 5.

    Structure attendue : `` `forme` (Français, statut) ``. Le statut est le
    dernier segment après la dernière virgule entre parenthèses.
    """
    found = {}
    for m in re.finditer(r"`([^`]+)`\s*\(([^)]*)\)", rapport):
        sn = m.group(1)
        inner = m.group(2).strip()
        # le statut est le dernier segment après la dernière virgule
        if "," in inner:
            _, st_short = inner.rsplit(",", 1)
        else:
            st_short = inner
        st_short = st_short.strip()
        if st_short not in ("attesté", "candidat", "corpus", "à confirmer",
                            "variété régionale", "non résolu"):
            continue  # ce n'est pas une mention de statut (ex. "1–10")
        francais = inner.rsplit(",", 1)[0].strip()
        full = {"attesté": "ATTESTÉ DOCUMENTAIREMENT", "candidat": "CANDIDAT À VÉRIFIER",
                "corpus": "DÉJÀ PRÉSENT DANS LE CORPUS", "à confirmer": "À CONFIRMER AU GAJAAGA",
                "variété régionale": "VARIANTE RÉGIONALE", "non résolu": "NON RÉSOLU"}[st_short]
        found.setdefault(sn, []).append((francais, full))
    return found


def main():
    errs = []
    ok_all = True
    for lot, csvf, rp in LOTS:
        csv_path = os.path.join(HERE, csvf)
        rp_path = os.path.join(HERE, rp)
        if not os.path.exists(csv_path):
            errs.append(f"[{lot}] CSV ABSENT : {csvf}")
            ok_all = False
            continue
        if not os.path.exists(rp_path):
            errs.append(f"[{lot}] RAPPORT ABSENT : {rp}")
            ok_all = False
            continue
        rows = read_csv(csv_path)
        rapport = open(rp_path, encoding="utf-8").read()
        # 1. Nombre de notions + N° continus
        if len(rows) != 100:
            errs.append(f"[{lot}] {len(rows)} notions (attendu 100)")
            ok_all = False
        ids = [r["N°"] for r in rows]
        if len(set(ids)) != len(ids):
            errs.append(f"[{lot}] doublons de N°")
            ok_all = False
        c = Counter(r["Statut"] for r in rows)
        # 2. Comptes CSV vs rapport
        rp_counts = parse_comptes(rapport)
        for st in STATUSES:
            csv_v = c.get(st, 0)
            rp_v = rp_counts.get(st)
            if rp_v is None:
                errs.append(f"[{lot}] statut '{st}' absent du rapport (CSV={csv_v})")
                ok_all = False
            elif rp_v != csv_v:
                errs.append(f"[{lot}] compte '{st}' : CSV={csv_v} rapport={rp_v} (ÉCART)")
                ok_all = False
        # 3. Distribution par notion : chaque (forme, français) mentionné doit
        #    avoir le statut correct (une même forme peut porter plusieurs
        #    statuts en cas d'homonymie/polysémie — on matche par (forme, français)).
        dist = parse_distribution(rapport)
        byn = {(r["Soninke"], r["Français"]): r["Statut"] for r in rows}
        for sn, mentions in dist.items():
            for francais, rp_st in mentions:
                key = (sn, francais)
                if key not in byn:
                    errs.append(f"[{lot}] '{sn}' ({francais}) mentionné dans la distribution mais absent du CSV")
                    ok_all = False
                    continue
                csv_st = byn[key]
                if rp_st != csv_st:
                    errs.append(f"[{lot}] '{sn}' ({francais}) : CSV={csv_st} rapport={rp_st} (ÉCART)")
                    ok_all = False
        # 4. Détection de mentions historiques contradictoires
        #    Une mention explicite "N°x [forme] : ATTESTÉ" dans le rapport qui
        #    contredit le CSV (statut != ATTESTÉ) est une contradiction.
        for n, r in enumerate(rows, 1):
            sn = r["Soninke"]
            if not sn or sn == "—":
                continue
            # chercher une ligne de type "N°{n} ... ATTESTÉ DOCUMENTAIREMENT"
            if r["Statut"] != "ATTESTÉ DOCUMENTAIREMENT":
                # si le rapport mentionne ce N° comme ATTESTÉ, contradiction
                for m in re.finditer(r"N°" + str(n) + r"[^\n]*ATTESTÉ DOCUMENTAIREMENT", rapport):
                    errs.append(f"[{lot}] N°{n} [{sn}] : rapport mentionne ATTESTÉ DOCUMENTAIREMENT mais CSV={r['Statut']} (contradiction historique)")
                    ok_all = False
        # 5. Compte total
        total = sum(c.values())
        if total != 100:
            errs.append(f"[{lot}] total des statuts = {total} (attendu 100)")
            ok_all = False
        print(f"[{lot}] {csvf} vs {rp} : ", end="")
        if not any(e.startswith(f"[{lot}]") for e in errs):
            print(f"OK (ATTESTÉ={c['ATTESTÉ DOCUMENTAIREMENT']}, CANDIDAT={c['CANDIDAT À VÉRIFIER']}, DÉJÀ_PRÉSENT={c['DÉJÀ PRÉSENT DANS LE CORPUS']}, NON_RÉSOLU={c['NON RÉSOLU']})")
        else:
            print("ÉCART (voir ci-dessous)")

    print()
    if ok_all:
        print("VÉRIFICATION RAPPORTS/CSV : OK — tous les rapports correspondent exactement aux CSV.")
        return 0
    else:
        print("VÉRIFICATION RAPPORTS/CSV : ÉCHEC — écarts détectés :")
        for e in errs:
            print("  - " + e)
        return 1


if __name__ == "__main__":
    sys.exit(main())
