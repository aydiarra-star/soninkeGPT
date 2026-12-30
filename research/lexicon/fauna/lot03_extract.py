#!/usr/bin/env python3
# Extraction LOT LOT 3 : oiseaux et especes aviaires - 100 notions.
# Le script est en LECTURE SEUL : il n'modifie aucun fichier de corpus.

import csv, re, os, argparse

CSV_FIELD_LIMIT = 10**7
csv.field_size_limit(CSV_FIELD_LIMIT)

# Chemins relatifs robustes, calcules depuis ce fichier (research/lexicon/fauna/).
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("SONINKEGPT_ROOT") or os.path.abspath(os.path.join(HERE, "..", "..", ".."))
BASE_LEX = os.path.join(ROOT, "data", "source", "lexique-soninke-fr-base.csv")
FAUNE_REG = os.path.join(ROOT, "data", "candidates", "recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv")
ATT_REG = os.path.join(ROOT, "data", "candidates", "attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv")

# 100 notions : (n, french_fr, list of french keywords to match)
NOTIONS = [
    (1, "Poule", ["poule"]),
    (2, "Coq", ["coq"]),
    (3, "Poussin", ["poussin"]),
    (4, "Poule pondeuse", ["poule pondeuse"]),
    (5, "Poule couveuse", ["poule couveuse"]),
    (6, "Poulet", ["poulet"]),
    (7, "Pintade", ["pintade"]),
    (8, "Pintadeau", ["pintadeau"]),
    (9, "Canard", ["canard"]),
    (10, "Cane", ["cane"]),
    (11, "Caneton", ["caneton"]),
    (12, "Oie", ["oie"]),
    (13, "Oison", ["oison"]),
    (14, "Dindon", ["dindon"]),
    (15, "Dinde", ["dinde"]),
    (16, "Perdrix", ["perdrix"]),
    (17, "Caille", ["caille"]),
    (18, "Tourterelle", ["tourterelle"]),
    (19, "Pigeon sauvage", ["pigeon sauvage"]),
    (20, "Pigeon domestique", ["pigeon domestique", "pigeon"]),
    (21, "Faisan", ["faisan"]),
    (22, "Francolin", ["francolin"]),
    (23, "Outarde", ["outarde"]),
    (24, "Autruche", ["autruche"]),
    (25, "Coucou", ["coucou"]),
    (26, "Huppe fasciée", ["huppe fasciée", "huppe"]),
    (27, "Calao", ["calao"]),
    (28, "Guêpier", ["guêpier"]),
    (29, "Rollier", ["rollier"]),
    (30, "Martin-pêcheur", ["martin-pêcheur", "martin pêcheur"]),
    (31, "Aigle", ["aigle"]),
    (32, "Aigle pêcheur", ["aigle pêcheur", "aigle pecheur"]),
    (33, "Faucon", ["faucon"]),
    (34, "Épervier", ["épervier"]),
    (35, "Buse", ["buse"]),
    (36, "Vautour", ["vautour"]),
    (37, "Vautour charognard", ["vautour charognard"]),
    (38, "Milan", ["milan"]),
    (39, "Balbuzard pêcheur", ["balbuzard"]),
    (40, "Chouette", ["chouette"]),
    (41, "Hibou", ["hibou"]),
    (42, "Effraie", ["effraie"]),
    (43, "Busard", ["busard"]),
    (44, "Faucon crécerelle", ["faucon crécerelle", "crecerelle"]),
    (45, "Autre rapace nocturne", ["rapace nocturne"]),
    (46, "Héron", ["héron"]),
    (47, "Grande aigrette", ["grande aigrette", "aigrette"]),
    (48, "Petite aigrette", ["petite aigrette"]),
    (49, "Cigogne", ["cigogne"]),
    (50, "Grue", ["grue"]),
    (51, "Flamant rose", ["flamant rose", "flamant"]),
    (52, "Pélican", ["pélican"]),
    (53, "Cormoran", ["cormoran"]),
    (54, "Canard sauvage", ["canard sauvage"]),
    (55, "Sarcelle", ["sarcelle"]),
    (56, "Bécasse", ["bécasse"]),
    (57, "Bécassine", ["bécassine"]),
    (58, "Chevalier", ["chevalier"]),
    (59, "Avocette", ["avocette"]),
    (60, "Ibis", ["ibis"]),
    (61, "Moineau", ["moineau"]),
    (62, "Hirondelle", ["hirondelle"]),
    (63, "Martinet", ["martinet"]),
    (64, "Bergeronnette", ["bergeronnette"]),
    (65, "Bergeronnette printanière", ["bergeronnette printanière", "printanière"]),
    (66, "Tisserin", ["tisserin"]),
    (67, "Veuve dominicaine", ["veuve dominicaine"]),
    (68, "Chardonneret", ["chardonneret"]),
    (69, "Serin", ["serin"]),
    (70, "Bulbul", ["bulbul"]),
    (71, "Souimanga", ["souimanga"]),
    (72, "Rouge-gorge", ["rouge-gorge", "rouge gourgé"]),
    (73, "Rossignol", ["rossignol"]),
    (74, "Alouette", ["alouette"]),
    (75, "Corbeau", ["corbeau"]),
    (76, "Plume", ["plume"]),
    (77, "Aile", ["aile"]),
    (78, "Bec", ["bec"]),
    (79, "Patte", ["patte"]),
    (80, "Serre", ["serre"]),
    (81, "Griffe", ["griffe"]),
    (82, "Queue", ["queue"]),
    (83, "Aile déployée", ["aile déployée", "aile deployée"]),
    (84, "Plumage", ["plumage"]),
    (85, "Crête", ["crête", "crete"]),
    (86, "Barbe (ornement)", ["barbe"]),
    (87, "Œuf", ["œuf", "oeuf"]),
    (88, "Coquille d'œuf", ["coquille"]),
    (89, "Nid", ["nid"]),
    (90, "Nidification", ["nidification", "nidifier"]),
    (91, "Voler (pour un oiseau)", ["voler"]),
    (92, "Chanter", ["chanter"]),
    (93, "Pépier", ["pépier", "pepier"]),
    (94, "Croasser", ["croasser"]),
    (95, "Crier (cri d'oiseau)", ["crier"]),
    (96, "Picorer", ["picorer"]),
    (97, "Couver", ["couver"]),
    (98, "Éclore", ["éclore", "eclors"]),
    (99, "Migrer", ["migrer"]),
    (100, "Se percher", ["percher"]),
]


def load_rows(path):
    with open(path, newline="", encoding="utf-8") as f:
        r = csv.DictReader(f, delimiter=";")
        return list(r)


def word_boundary_match(text, kw):
    """Match whole word for short keywords, substring for phrases."""
    text = (text or "").lower()
    kw = kw.lower()
    if " " in kw:
        return kw in text
    return re.search(r'(?<![a-zàâäéèêëîïôöûüç])' + re.escape(kw) + r'(?![a-zàâäéèêëîïôöûüç])', text)


def scan(rows, notions):
    results = {}
    for n, fr, kws in notions:
        results[n] = []
        seen = set()
        for row in rows:
            fran = row.get("francais") or row.get("français") or ""
            sn = (row.get("soninke") or "").strip()
            if not sn:
                continue
            hit = any(word_boundary_match(fran, k) for k in kws)
            if hit:
                key = (sn, fran)
                if key in seen:
                    continue
                seen.add(key)
                results[n].append({
                    "soninke": sn,
                    "francais": fran,
                    "categorie": row.get("categorie", ""),
                    "statut": row.get("statut", ""),
                    "source": row.get("source", ""),
                    "definition": (row.get("definition") or "")[:300],
                    "variantes": row.get("variantes", ""),
                })
    return results


def main():
    base = load_rows(BASE_LEX)
    faune = load_rows(FAUNE_REG)
    attestation = load_rows(ATT_REG)

    print("=== LOT 3 : EXTRACTION DU LEXIQUE DE BASE ===\n")
    base_results = scan(base, NOTIONS)

    for n, fr, kws in NOTIONS:
        hits = base_results.get(n, [])
        print(f"## [{n}] {fr}  ({len(hits)} hit(s) dans le lexique de base)")
        for h in hits:
            print(f"    SNK={h['soninke']!r} | FR={h['francais']!r}")
            print(f"        cat={h['categorie']} | statut={h['statut']} | var={h['variantes']!r}")
            print(f"        source={h['source']}")
            if h['definition']:
                print(f"        def={h['definition']!r}")
        if not hits:
            print("    (aucune correspondance directe dans le lexique de base)")
        print()

    print("=== REGISTRE FAUNE (candidats) ===\n")
    faune_results = scan(faune, NOTIONS)
    for n, fr, kws in NOTIONS:
        hits = faune_results.get(n, [])
        if hits:
            print(f"## [{n}] {fr}  ({len(hits)} hit(s) dans le registre faune)")
            for h in hits:
                print(f"    SNK={h['soninke']!r} | FR={h['francais']!r} | statut={h['statut']}")
                print(f"        source={h['source']} | def={h['definition']!r}")
            print()

    print("=== REGISTRE ATTESTATIONS REFERENT ===\n")
    att_results = scan(attestation, NOTIONS)
    for n, fr, kws in NOTIONS:
        hits = att_results.get(n, [])
        if hits:
            print(f"## [{n}] {fr}  ({len(hits)} hit(s) attestation referent)")
            for h in hits:
                print(f"    SNK={h['soninke']!r} | FR={h['francais']!r} | statut={h['statut']}")
                print(f"        source={h['source']} | def={h['definition']!r}")
            print()

    print("=== TOTALS ===")
    tot_base = sum(len(base_results[n]) for n, _, _ in NOTIONS)
    tot_faune = sum(len(faune_results[n]) for n, _, _ in NOTIONS)
    tot_att = sum(len(att_results[n]) for n, _, _ in NOTIONS)
    print(f"Hits dans lexique base : {tot_base}")
    print(f"Hits dans registre faune : {tot_faune}")
    print(f"Hits dans attestations : {tot_att}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Extraction (lecture seule)")
    ap.add_argument("--check", action="store_true", help="Mode verification : aucune ecriture, diagnostic uniquement")
    a = ap.parse_args()
    if a.check:
        # Vérification de la structure et de la lisibilité des sources (pas juste l'existence)
        print("=== VÉRIFICATION DES SOURCES (structure + lisibilité, aucune écriture) ===")
        all_ok = True
        for name, p, expect_cols in [
            ("BASE_LEX", BASE_LEX, ["id","soninke","francais","statut"]),
            ("FAUNE_REG", FAUNE_REG, ["candidate_id","soninke","francais","statut"]),
            ("ATT_REG", ATT_REG, ["candidate_id","soninke","francais","statut"]),
        ]:
            try:
                if not os.path.exists(p):
                    print(f"  [{name}] INACCESSIBLE : {p}")
                    all_ok = False
                    continue
                with open(p, newline="", encoding="utf-8") as fh:
                    reader = csv.DictReader(fh, delimiter=";")
                    cols = reader.fieldnames or []
                    n = sum(1 for _ in reader)
                missing = [c for c in expect_cols if c not in cols]
                if missing:
                    print(f"  [{name}] STRUCTURE INCOMPLÈTE : colonnes manquantes {missing} -> {p}")
                    all_ok = False
                else:
                    print(f"  [{name}] OK : {n} lignes, colonnes attendues présentes -> {p}")
            except Exception as e:
                print(f"  [{name}] LISIBLE : ERREUR {e} -> {p}")
                all_ok = False
        if not all_ok:
            raise SystemExit("Garde-fou : sources non vérifiables (structure/lisibilité)")
        print("  Mode vérification : toutes les sources sont structurées et lisibles. Aucune écriture.")
    else:
        main()
