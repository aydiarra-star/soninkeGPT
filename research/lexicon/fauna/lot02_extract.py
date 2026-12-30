#!/usr/bin/env python3
# Extraction LOT LOT 2 : insectes, arachnides et autres petites créatures - 100 notions.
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
    (1, "Moustique", ["moustique"]),
    (2, "Mouche", ["mouche"]),
    (3, "Mouche domestique", ["mouche domestique"]),
    (4, "Mouche bleue", ["mouche bleue"]),
    (5, "Moucheron", ["moucheron"]),
    (6, "Abeille", ["abeille"]),
    (7, "Abeille sauvage", ["abeille sauvage"]),
    (8, "Guêpe", ["guêpe"]),
    (9, "Frelon", ["frelon"]),
    (10, "Bourdon", ["bourdon"]),
    (11, "Papillon", ["papillon"]),
    (12, "Chenille", ["chenille"]),
    (13, "Libellule", ["libellule"]),
    (14, "Demoiselle (insecte)", ["demoiselle"]),
    (15, "Cigale", ["cigale"]),
    (16, "Criquet", ["criquet"]),
    (17, "Sauterelle", ["sauterelle"]),
    (18, "Locuste", ["locuste"]),
    (19, "Termite ailé", ["termite ailé", "termite ail"]),
    (20, "Fourmi volante", ["fourmi volante", "fourmi ail"]),
    (21, "Fourmi", ["fourmi"]),
    (22, "Fourmi noire", ["fourmi noire"]),
    (23, "Fourmi rouge", ["fourmi rouge"]),
    (24, "Fourmi magnan", ["fourmi magnan", "magnan"]),
    (25, "Termite", ["termite"]),
    (26, "Blatte", ["blatte"]),
    (27, "Cafard", ["cafard"]),
    (28, "Grillon", ["grillon"]),
    (29, "Criquet terrestre", ["criquet terrestre"]),
    (30, "Perce-oreille", ["perce-oreille", "perce oreille"]),
    (31, "Punaise", ["punaise"]),
    (32, "Punaise de lit", ["punaise de lit"]),
    (33, "Puce", ["puce"]),
    (34, "Pou", ["pou"]),
    (35, "Morpion", ["morpion"]),
    (36, "Coléoptère", ["coléoptère", "coleoptère"]),
    (37, "Scarabée", ["scarabée"]),
    (38, "Bousier", ["bousier"]),
    (39, "Charançon", ["charançon"]),
    (40, "Coccinelle", ["coccinelle"]),
    (41, "Araignée", ["araignée", "araignee"]),
    (42, "Grande araignée", ["grande araignée", "araignée"]),
    (43, "Araignée sauteuse", ["araignée sauteuse", "araignée"]),
    (44, "Araignée venimeuse", ["araignée venimeuse", "araignée"]),
    (45, "Toile d'araignée", ["toile d'araignée", "toile d araignée"]),
    (46, "Scorpion", ["scorpion"]),
    (47, "Scorpion noir", ["scorpion noir"]),
    (48, "Scorpion jaune", ["scorpion jaune"]),
    (49, "Tique", ["tique"]),
    (50, "Acarien", ["acarien"]),
    (51, "Ver de terre", ["ver de terre"]),
    (52, "Ver intestinal", ["ver intestinal"]),
    (53, "Ver parasite", ["ver parasite"]),
    (54, "Sangsue", ["sangsue"]),
    (55, "Mille-pattes", ["mille-pattes", "mille pattes"]),
    (56, "Cent-pattes", ["cent-pattes", "cent pattes"]),
    (57, "Iule", ["iule"]),
    (58, "Larve d'insecte", ["larve"]),
    (59, "Asticot", ["asticot"]),
    (60, "Chenille processionnaire", ["chenille processionnaire", "processionnaire"]),
    (61, "Escargot", ["escargot"]),
    (62, "Limacine", ["limace"]),
    (63, "Coquille d'escargot", ["coquille"]),
    (64, "Œuf d'escargot", ["œuf d'escargot", "escargot"]),
    (65, "Palourde", ["palourde"]),
    (66, "Moule d'eau douce", ["moule d'eau", "moule"]),
    (67, "Petite crevette", ["crevette"]),
    (68, "Larve de moustique", ["larve de moustique", "moustique"]),
    (69, "Têtard", ["têtard", "tetard"]),
    (70, "Petit crustacé aquatique", ["crustacé"]),
    (71, "Insecte piqueur", ["piqueur"]),
    (72, "Insecte suceur de sang", ["suceur", "sucer"]),
    (73, "Insecte destructeur des cultures", ["destructeur des cultures", "cultures"]),
    (74, "Insecte du mil", ["insecte du mil", "du mil"]),
    (75, "Insecte du riz", ["insecte du riz", "du riz"]),
    (76, "Insecte des réserves alimentaires", ["réserves alimentaires", "reserves"]),
    (77, "Insecte du bois", ["insecte du bois", "du bois"]),
    (78, "Insecte des vêtements", ["vêtements", "vetements"]),
    (79, "Insecte parasite des animaux", ["parasite des animaux"]),
    (80, "Insecte parasite de l'être humain", ["parasite de l", "être humain"]),
    (81, "Aile d'insecte", ["aile"]),
    (82, "Antenne", ["antenne"]),
    (83, "Patte d'insecte", ["patte"]),
    (84, "Aiguillon", ["aiguillon"]),
    (85, "Dard", ["dard"]),
    (86, "Mandibule", ["mandibule"]),
    (87, "Carapace", ["carapace"]),
    (88, "Œuf d'insecte", ["œuf", "oeuf"]),
    (89, "Chrysalide", ["chrysalide"]),
    (90, "Mue d'insecte", ["mue"]),
    (91, "Piquer", ["piquer"]),
    (92, "Mordre", ["mordre"]),
    (93, "Ramper", ["ramper"]),
    (94, "Voler (pour un insecte)", ["voler"]),
    (95, "Bourdonner", ["bourdonner"]),
    (96, "Fourmiller", ["fourmiller"]),
    (97, "Essaimer", ["essaimer"]),
    (98, "Tisser une toile", ["tisser"]),
    (99, "Se transformer en adulte", ["se transformer", "transformer en adulte"]),
    (100, "Infestation d'insectes", ["infestation"]),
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

    print("=== LOT 2 : EXTRACTION DU LEXIQUE DE BASE ===\n")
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
