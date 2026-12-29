#!/usr/bin/env python3
# Extraction LOT LOT 1 : animaux domestiques et elevation - 100 notions.
# Le script est en LECTURE SEUL : il n'modifie aucun fichier de corpus.

import csv, re, os, argparse

CSV_FIELD_LIMIT = 10**7
csv.field_size_limit(CSV_FIELD_LIMIT)

# Chemins relatifs robustes, calcules depuis ce fichier (research/lexicon/fauna/).
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("SONINKEGPT_ROOT") or os.path.abspath(os.path.join(HERE, "..", "..", ".."))
BASE_LEX = os.path.join(ROOT, "data", "source", "lexique-soninke-fr-base.csv")
DEFS_RED = os.path.join(ROOT, "data", "source", "definitions-redigees.csv")
FAUNE_REG = os.path.join(ROOT, "data", "candidates", "recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv")
ATT_REG = os.path.join(ROOT, "data", "candidates", "attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv")

# 100 notions : (n, french_fr, list of french keywords to match)
NOTIONS = [
    (1, "Bœuf", ["bœuf"]),
    (2, "Vache", ["vache"]),
    (3, "Taureau", ["taureau"]),
    (4, "Veau", ["veau"]),
    (5, "Génisse", ["génisse"]),
    (6, "Bouvillon", ["bouvillon"]),
    (7, "Zébu", ["zébu"]),
    (8, "Bœuf castré", ["bœuf castré"]),
    (9, "Troupeau de bovins", ["troupeau de bovins", "troupeau bovin"]),
    (10, "Cornes", ["cornes"]),
    (11, "Mouton", ["mouton"]),
    (12, "Brebis", ["brebis"]),
    (13, "Bélier", ["bélier"]),
    (14, "Agneau", ["agneau"]),
    (15, "Agnelle", ["agnelle"]),
    (16, "Mouton castré", ["mouton castré"]),
    (17, "Troupeau de moutons", ["troupeau de moutons"]),
    (18, "Laine", ["laine"]),
    (19, "Toison", ["toison"]),
    (20, "Bêlement", ["bêlement"]),
    (21, "Chèvre", ["chèvre"]),
    (22, "Bouc", ["bouc"]),
    (23, "Chevreau", ["chevreau"]),
    (24, "Chevrette", ["chevrette"]),
    (25, "Chèvre laitière", ["chèvre laitière"]),
    (26, "Chèvre gestante", ["chèvre gestante"]),
    (27, "Troupeau de chèvres", ["troupeau de chèvres"]),
    (28, "Cornes de chèvre", ["cornes de chèvre"]),
    (29, "Lait de chèvre", ["lait de chèvre"]),
    (30, "Chevreau nouveau-né", ["chevreau nouveau-né"]),
    (31, "Cheval", ["cheval"]),
    (32, "Jument", ["jument"]),
    (33, "Étalon", ["étalon"]),
    (34, "Poulain", ["poulain"]),
    (35, "Pouliche", ["pouliche"]),
    (36, "Âne", ["âne"]),
    (37, "Ânesse", ["ânesse"]),
    (38, "Ânon", ["ânon"]),
    (39, "Mulet", ["mulet"]),
    (40, "Mule", ["mule"]),
    (41, "Chien", ["chien"]),
    (42, "Chienne", ["chienne"]),
    (43, "Chiot", ["chiot"]),
    (44, "Chat", ["chat"]),
    (45, "Chatte", ["chatte"]),
    (46, "Chaton", ["chaton"]),
    (47, "Lapin domestique", ["lapin domestique"]),
    (48, "Cobaye", ["cobaye"]),
    (49, "Pigeon domestique", ["pigeon domestique", "pigeon"]),
    (50, "Tourterelle domestique", ["tourterelle"]),
    (51, "Coq", ["coq"]),
    (52, "Poule", ["poule"]),
    (53, "Poussin", ["poussin"]),
    (54, "Poule pondeuse", ["poule pondeuse"]),
    (55, "Poule couveuse", ["poule couveuse"]),
    (56, "Canard", ["canard"]),
    (57, "Cane", ["cane"]),
    (58, "Caneton", ["caneton"]),
    (59, "Oie", ["oie"]),
    (60, "Dindon", ["dindon"]),
    (61, "Naissance animale", ["naissance"]),
    (62, "Mise bas", ["mise bas"]),
    (63, "Gestation", ["gestation"]),
    (64, "Accouplement", ["accouplement"]),
    (65, "Fécondation", ["fécondation"]),
    (66, "Allaitement", ["allaitement"]),
    (67, "Sevrage", ["sevrage"]),
    (68, "Croissance animale", ["croissance"]),
    (69, "Mue", ["mue"]),
    (70, "Mort d'un animal", ["mort"]),
    (71, "Pâturage", ["pâturage"]),
    (72, "Fourrage", ["fourrage"]),
    (73, "Foin", ["foin"]),
    (74, "Herbe fraîche", ["herbe fraîche"]),
    (75, "Son de céréales", ["son de céréales"]),
    (76, "Aliment pour animaux", ["aliment pour animaux"]),
    (77, "Abreuvoir", ["abreuvoir"]),
    (78, "Mangeoire", ["mangeoire"]),
    (79, "Étable", ["étable"]),
    (80, "Bergerie", ["bergerie"]),
    (81, "Poulailler", ["poulailler"]),
    (82, "Enclos", ["enclos"]),
    (83, "Berger", ["berger"]),
    (84, "Éleveur", ["éleveur"]),
    (85, "Traire", ["traire"]),
    (86, "Faire paître", ["faire paître"]),
    (87, "Abreuver", ["abreuver"]),
    (88, "Nourrir les animaux", ["nourrir les animaux"]),
    (89, "Attacher un animal", ["attacher un animal"]),
    (90, "Garder un troupeau", ["garder un troupeau"]),
    (91, "Patte", ["patte"]),
    (92, "Sabot", ["sabot"]),
    (93, "Museau", ["museau"]),
    (94, "Queue", ["queue"]),
    (95, "Crinière", ["crinière"]),
    (96, "Peau animale", ["peau animale"]),
    (97, "Corne", ["corne"]),
    (98, "Mamelle", ["mamelle"]),
    (99, "Maladie animale", ["maladie animale"]),
    (100, "Parasite animal", ["parasite animal"]),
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
    """Return {notion_n: [(soninke, french, cat, statut, source, def, variants), ...]}"""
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
                    "fichier": path_short(row),
                })
    return results


def path_short(row):
    return "lexique-base"


def main():
    base = load_rows(BASE_LEX)
    defs = load_rows(DEFS_RED)
    faune = load_rows(FAUNE_REG)
    attestation = load_rows(ATT_REG)

    print("=== LOT 1 : EXTRACTION DU LEXIQUE DE BASE ===\n")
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
