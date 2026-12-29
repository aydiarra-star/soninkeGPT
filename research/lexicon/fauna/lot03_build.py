#!/usr/bin/env python3
# Generation des livrables LOT LOT 3 : oiseaux et especes aviaires - 100 notions.
# Fichiers de travail uniquement ; aucun fichier de corpus n'est modifie.
import csv, os, argparse
from collections import Counter

# Chemins relatifs robustes, calcules depuis ce fichier (research/lexicon/fauna/).
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("SONINKEGPT_ROOT") or os.path.abspath(os.path.join(HERE, "..", "..", ".."))
# Les livrables sont deposés dans le meme dossier que les scripts.
OUT = HERE


STATUSES = {"ATTESTÉ DOCUMENTAIREMENT","CANDIDAT À VÉRIFIER","VARIANTE RÉGIONALE","À CONFIRMER AU GAJAAGA","NON RÉSOLU","DÉJÀ PRÉSENT DANS LE CORPUS"}

# (n, francais, soninke, region, definition, source, statut, variantes_csv, note_non_resolu)
ROWS = [
(1,"Poule","selinŋe","non précisé","Poule, poulet.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","selinyeere; selinyelle","selinyeere = poule qui n'a pas encore pondu ; selinyelle = œuf de poule. ñangañanga = poule d'eau (sens distinct, exclu du principal)."),
(2,"Coq","ganma","Gajaaga / Bakel","Coq, oiseau mâle.","Dictionnaire soninké (Google Doc) g–k; Glossaire communautaire · RES-0307","ATTESTÉ DOCUMENTAIREMENT","selinganma","dikidiki = marcher comme un coq (verbe, sens distinct)."),
(3,"Poussin","","","","","NON RÉSOLU","","Pas de forme spécifique ; selinŋe = poule/poulet générique (pas le petit)."),
(4,"Poule pondeuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(5,"Poule couveuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(6,"Poulet","selinŋe","non précisé","Poule, poulet.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","donga = gésier (poulet), jobi-jobi = manger (poulet) — sens distincts."),
(7,"Pintade","kengele","Gajaaga / Bakel","Pintade.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","kenne; bedere",""),
(8,"Pintadeau","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(9,"Canard","Wandalle","Gajaaga / Bakel","Canard.","Lot lexical T–W validé par le référent linguistique 2026-12-22; Dictionnaire soninké SIL/IPS L–Y","ATTESTÉ DOCUMENTAIREMENT","kokoone; korolle","kokoone = canard casqué ; korolle = variété de canard."),
(10,"Cane","xaxara","non précisé","Petit oiseau rouge ; cane.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Sens et espèce à confirmer."),
(11,"Caneton","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(12,"Oie","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(13,"Oison","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(14,"Dindon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(15,"Dinde","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(16,"Perdrix","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(17,"Caille","jaxanŋoña","Gajaaga / Bakel","Caille.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","",""),
(18,"Tourterelle","boore","non précisé","Tourterelle, pigeon.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","jaajinboore; janjinboore; madixanxurusi; xuduxudu; Boorinxulle","jaajinboore = tourterelle domestique ; madixanxurusi = tourterelle (validé référent) ; Boorinxulle = tourterelle (régional)."),
(19,"Pigeon sauvage","","","","","NON RÉSOLU","","Pas de forme spécifique ; boore = tourterelle/pigeon générique."),
(20,"Pigeon domestique","baxubaxu","non précisé","Pigeon.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","boore; makkaboore; Boore","makkaboore = pigeon variété (validé référent) ; biri = pigeon de Guinée ; Boore = pigeon (régional)."),
(21,"Faisan","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(22,"Francolin","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(23,"Outarde","jaxaŋooñe","Gajaaga / Bakel","Outarde.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","",""),
(24,"Autruche","firige","non précisé","Autruche.","Dictionnaire soninké.docx; Source lexicale régionale · RES-0238","CANDIDAT À VÉRIFIER","",""),
(25,"Coucou","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(26,"Huppe fasciée","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(27,"Calao","Kanjanbare","Gajaaga / Bakel","Calao.","Glossaire communautaire — à vérifier · RES-0251","DÉJÀ PRÉSENT DANS LE CORPUS","kuume","kanjanbare = Calao à bec rouge (validé référent_linguistique) ; kuume = calao d'Abyssinie."),
(28,"Guêpier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(29,"Rollier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(30,"Martin-pêcheur","karadige","Gajaaga / Bakel","Vautour, épervier, martin pêcheur (polysémie).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","janba","Polysémie forte — sens spécifique « martin pêcheur » à confirmer ; janba = même polysémie (verbe/nom)."),
(31,"Aigle","gope","Gajaaga / Bakel","Aigle.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","goppe; kolice; luuxo","goppe = rapace/faucon (régional) ; kolice = aigle à tête blanche ; luuxo = aigle variété (validé référent)."),
(32,"Aigle pêcheur","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(33,"Faucon","goppe","non précisé","Rapace, faucon.","Source lexicale régionale — à vérifier · RES-0239","CANDIDAT À VÉRIFIER","","gope = aigle (sens proche, distinct à ne pas fondre sans validation)."),
(34,"Épervier","karadige","Gajaaga / Bakel","Vautour, épervier, martin pêcheur (polysémie).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","janba","Polysémie forte — sens spécifique « épervier » à confirmer."),
(35,"Buse","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(36,"Vautour","karadige","Gajaaga / Bakel","Vautour.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","janba","janba = polysémie vautour/épervier/martin pêcheur ; Karadige = vautour (régional)."),
(37,"Vautour charognard","","","","","NON RÉSOLU","","Pas de forme spécifique ; karadige = vautour générique."),
(38,"Milan","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(39,"Balbuzard pêcheur","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(40,"Chouette","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(41,"Hibou","gurugute","Gajaaga / Bakel","Hibou.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","suxunñanjaare; gurugutte","suxunñanjaare = hibou (externe) ; gurugutte = hibou (régional)."),
(42,"Effraie","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(43,"Busard","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(44,"Faucon crécerelle","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(45,"Autre rapace nocturne","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(46,"Héron","jitooregume","Gajaaga / Bakel","Héron.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","jenjerinxulle; waaliwaali","jenjerinxulle = aigrette/pique-bœuf ; waaliwaali = aigrette/pique-bœuf (externe)."),
(47,"Grande aigrette","jenjerinxulle","Gajaaga / Bakel","Aigrette, pique-bœuf (héron garde-bœuf).","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","waaliwaali; Saaxo","Saaxo = aigrette (régional)."),
(48,"Petite aigrette","","","","","NON RÉSOLU","","Pas de forme spécifique ; jenjerinxulle = aigrette générique."),
(49,"Cigogne","jinme","Gajaaga / Bakel","Cigogne.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","suxunjanme; jin-xulle","suxunjanme = cigogne (externe) ; jin-xulle = cigogne (référent, lot L57-L70)."),
(50,"Grue","xumaare","non précisé","Grue couronnée, paon.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","kamara; kumare",""),
(51,"Flamant rose","saaxulle","non précisé","Flamant.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(52,"Pélican","Dibongué","historique (Sénégal, non précisé)","Pélican.","Faidherbe, Langues sénégalaises, 1887, p. 141 (domaine public)","ATTESTÉ DOCUMENTAIREMENT","","Attestation historique ; OCR à vérifier, confidence basse ; normalisation proposée : dibonge."),
(53,"Cormoran","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(54,"Canard sauvage","sanbatunnane","non précisé","Variété de canard sauvage plongeon.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(55,"Sarcelle","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(56,"Bécasse","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(57,"Bécassine","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(58,"Chevalier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(59,"Avocette","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(60,"Ibis","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(61,"Moineau","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(62,"Hirondelle","firifiraane","non précisé","Martinet, hirondelle.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","Firin-firaane","Firin-firaane = hirondelle (régional)."),
(63,"Martinet","borondonyelinŋe","non précisé","Variété d'oiseau peu farouche, martinet.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","firifiraane","firifiraane = martinet, hirondelle (sens proche)."),
(64,"Bergeronnette","ciloone","non précisé","Bergeronnette (motacillidés).","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","",""),
(65,"Bergeronnette printanière","","","","","NON RÉSOLU","","Pas de forme spécifique ; ciloone = bergeronnette générique."),
(66,"Tisserin","legano","Gajaaga / Bakel","Tisserin.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","lagano",""),
(67,"Veuve dominicaine","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(68,"Chardonneret","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(69,"Serin","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(70,"Bulbul","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(71,"Souimanga","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(72,"Rouge-gorge","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(73,"Rossignol","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(74,"Alouette","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(75,"Corbeau","Xaaxe","Gajaaga / Bakel","Corbeau, identification incertaine.","Glossaire communautaire — à vérifier · RES-0259","DÉJÀ PRÉSENT DANS LE CORPUS","","Identification espèce incertaine — à confirmer localement."),
(76,"Plume","yìntê","Gajaaga / Bakel","Plume, poil.","CNRS — transcription tonale · RES-0169","DÉJÀ PRÉSENT DANS LE CORPUS","xalibe","xalibe = stylo/crayon/plume (sens moderne, distinct)."),
(77,"Aile","kanpe","Gajaaga / Bakel","Aile (d'un oiseau).","LGIDF CNRS lexique des noms; validation référent — lot 27","CANDIDAT À VÉRIFIER","kánpè",""),
(78,"Bec","Soome","non précisé","Lèvre, bec, trompe d'éléphant (polysémie).","glossaire_communautaire_web (soninkara.com); validation référent — lot 27","CANDIDAT À VÉRIFIER","","Polysémie forte — sens « bec » spécifique à confirmer. kanjanbare = Calao à bec rouge (faux positif, exclu)."),
(79,"Patte","tâ","Gajaaga / Bakel","Pied, patte.","CNRS — transcription tonale · RES-0179","DÉJÀ PRÉSENT DANS LE CORPUS","kíttè","gada = entrave pour les animaux (sens distinct)."),
(80,"Serre","","","","","NON RÉSOLU","","Pas de forme spécifique (serre d'oiseau)."),
(81,"Griffe","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(82,"Queue","qoqqe","non précisé","Queue d'un animal.","CNRS lexique des noms; Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","xoqe; qóqqè","yade = queue/sexe de bœuf (terme poli) ; janpi = houppe de la queue."),
(83,"Aile déployée","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(84,"Plumage","","","","","NON RÉSOLU","","Faux positif : Leelaane = oiseau au plumage noir (pas « plumage »)."),
(85,"Crête","jonbo","Gajaaga / Bakel","Crête (polysémie : fleurir / fleur de maïs / crête).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","","Polysémie forte — sens « crête » d'oiseau à confirmer."),
(86,"Barbe (ornement)","Singe","non précisé","Barbe.","glossaire_communautaire_web (soninkara.com); validation référent — lot 27","CANDIDAT À VÉRIFIER","","Glossaire communautaire — sens « barbe » d'ornement à confirmer."),
(87,"Œuf","yelle","non précisé","Œuf.","Glossaire Soninkara T-Z","À CONFIRMER AU GAJAAGA","selinxabaane; yèllê; selinyelle","Glossaire + externes ; selinyelle = œuf de poule/cheville du pied."),
(88,"Coquille d'œuf","","","","","NON RÉSOLU","","Faux positif : xaafura = moule/coquille d'huître (sens différent)."),
(89,"Nid","sonka","non précisé","Nid.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","konsa",""),
(90,"Nidification","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(91,"Voler (pour un oiseau)","kanpi","Gajaaga / Bakel","Voler dans l'air, en parlant d'un oiseau.","CNRS lexique des verbes; validation référent — lot 27","CANDIDAT À VÉRIFIER","kanpindi","kanpindi = voler (faire). fayi = marqueur aspectuel (sens distinct)."),
(92,"Chanter","suge","Gajaaga / Bakel","Chanter.","Liste référent","ATTESTÉ DOCUMENTAIREMENT","suugu","suugu = chanter (externe). jakki = flatter/chanter des louanges (sens distinct)."),
(93,"Pépier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(94,"Croasser","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(95,"Crier (cri d'oiseau)","xaru","Gajaaga / Bakel","Crier, pousser un cri (sens générique).","Liste référent","CANDIDAT À VÉRIFIER","gangi; geeje; gangu","Sens générique « crier » ; cri d'oiseau spécifique à confirmer."),
(96,"Picorer","sopi","non précisé","Hacher, trancher, picorer, piquer (serpent) (polysémie).","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Polysémie forte — sens « picorer » d'oiseau à confirmer."),
(97,"Couver","xeefu","non précisé","Couver les œufs.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(98,"Éclore","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(99,"Migrer","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(100,"Se percher","","","","","NON RÉSOLU","","Pas de forme trouvée."),
]

def _resolve_dest(path):
    """Resolute le chemin reel (realpath) et detecte les liens symboliques.

    Retourne (real_path, via_symlink_outside_here).
    """
    abs_path = os.path.abspath(path)
    here_abs = os.path.abspath(HERE)
    # realpath resolut les liens symboliques
    real_path = os.path.realpath(abs_path)
    # Detecter si un lien symbolique intermediaire conduit hors de HERE.
    # On examine chaque element du chemin : si un sous-element est un symlink,
    # sa destination reelle doit rester sous here_abs.
    parts = abs_path.split(os.sep)
    cur = os.sep
    via_symlink_out = False
    for p in parts[1:]:
        cur = os.path.join(cur, p) if cur else p
        try:
            if os.path.islink(cur):
                target = os.path.realpath(cur)
                if not target.startswith(here_abs + os.sep) and target != here_abs:
                    via_symlink_out = True
        except OSError:
            pass
    return real_path, via_symlink_out


def wcsv(path, header, rows, check=False, force=False):
    """Ecrire un CSV de livrable, avec garde-fous stricts.

    - Mode verification (check=True) : aucune ecriture, simulation + coherence.
    - Ecriture autorisee UNIQUEMENT sous HERE (research/lexicon/fauna/), verifiee
      via realpath (liens symboliques resolus, destinations reelles verifiees).
    - Refus des liens symboliques conduisant hors de HERE.
    - Interdiction d'ecrire dans data/, les audios et les autres dossiers du projet.
    - Ne jamais ecraser un fichier existant sans autorisation explicite (force=True).
    """
    abs_path = os.path.abspath(path)
    real_path, via_symlink_out = _resolve_dest(abs_path)
    here_abs = os.path.abspath(HERE)
    norm = real_path.replace(os.sep, "/")
    # Garde-fou A : lien symbolique conduisant hors de HERE
    if via_symlink_out:
        raise SystemExit(f"Garde-fou : lien symbolique refusé hors de {here_abs} : {path}")
    # Garde-fou B : destination reelle hors du dossier de livrables HERE
    if not real_path.startswith(here_abs + os.sep):
        raise SystemExit(f"Garde-fou : destination reelle interdite hors de {here_abs} : {path} (reel={real_path})")
    # Garde-fou C : dossiers protégés interdits (sur la destination reelle)
    for bad in ("/data/", "data/source", "data/candidates", "/audio", "/audios", "/.git"):
        if bad in norm:
            raise SystemExit(f"Garde-fou : destination reelle protégée refusée ({bad}) : {path}")
    if check:
        print(f"  [check] {os.path.basename(path)} : {len(rows)} lignes (aucune ecriture)")
        return
    if os.path.exists(abs_path) and not force:
        raise SystemExit(f"Garde-fou : refus d'écraser le fichier existant sans autorisation (--force) : {path}")
    with open(real_path, "w", newline="\n", encoding="utf-8-sig") as f:
        wr = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
        wr.writerow(header)
        wr.writerows(rows)
    print(f"  [ecrit] {os.path.basename(path)} : {len(rows)} lignes")



STATUSES = {"ATTESTÉ DOCUMENTAIREMENT","CANDIDAT À VÉRIFIER","VARIANTE RÉGIONALE","À CONFIRMER AU GAJAAGA","NON RÉSOLU","DÉJÀ PRÉSENT DANS LE CORPUS"}


def verifier_coherence(rows, label=""):
    """Vérifier la cohérence des données des ROWS (simulation, sans écriture).

    Vérifie : nombre = 100, continuité N°1..100, statuts valides,
    variantes ⊆ principal, non_resolus = statut NON RÉSOLU.
    Retourne une liste de messages d'erreur (vide si cohérent).
    """
    errs = []
    if len(rows) != 100:
        errs.append(f"nombre de notions = {len(rows)} (attendu 100)")
    nums = [r[0] for r in rows]
    if nums != list(range(1, len(rows) + 1)):
        errs.append(f"continuité des N° introuvable (ouvert {nums[0] if nums else '?'} .. {nums[-1] if nums else '?'})")
    for r in rows:
        if r[6] not in STATUSES:
            errs.append(f"N°{r[0]} ({r[1]}) : statut invalide {r[6]!r}")
    var_ids = {r[0] for r in rows if r[7] and r[7].strip()}
    if not var_ids <= set(range(1, 101)):
        errs.append(f"variantes hors du principal : {sorted(var_ids - set(range(1,101)))}")
    nr_ids = {r[0] for r in rows if r[6] == "NON RÉSOLU"}
    if not nr_ids <= set(range(1, 101)):
        errs.append("non-résolus hors du principal")
    return errs

def main(check=False, force=False):
    print(f"=== LOT 3 (oiseaux) : generation des livrables ===")
    print(f"Dossier de sortie : {OUT}")
    print(f"Mode : {'VERIFICATION (sans ecriture)' if check else 'ECRITURE'}")
    if check:
        errs = verifier_coherence(ROWS)
        print("  [cohérence] vérification des données attendues :")
        if errs:
            for e in errs:
                print(f"    ERREUR : {e}")
            raise SystemExit(f"Garde-fou : incohérence des données LOT ({len(errs)} erreur(s))")
        else:
            print("    OK : 100 notions, continuité, statuts, variantes, non-résolus cohérents")
    print()

    # 1. Tableau principal
    wcsv(os.path.join(OUT, "lot03_oiseaux_100.csv"),
         ["N°","Français","Soninke","Région","Définition","Source","Statut"],
         [[n,fr,sn,reg,d,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS],
         check=check, force=force)

    # 2. Variantes
    var_rows = [[n,fr,sn,var,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if var and var.strip()]
    wcsv(os.path.join(OUT, "lot03_oiseaux_variantes.csv"),
         ["N°","Français","Soninke principal","Variantes / formes alternatives","Source","Statut"],
         var_rows, check=check, force=force)

    # 3. Non résolus
    nr_rows = [[n,fr,note] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if st=="NON RÉSOLU"]
    wcsv(os.path.join(OUT, "lot03_oiseaux_non_resolus.csv"),
         ["N°","Français","Note / piste d'élicitation"],
         nr_rows, check=check, force=force)

    # Comptes pour le rapport
    c = Counter(st for (_,_,_,_,_,_,st,_,_) in ROWS)
    attested = c["ATTESTÉ DOCUMENTAIREMENT"]
    present = c["DÉJÀ PRÉSENT DANS LE CORPUS"]
    candidats = c["CANDIDAT À VÉRIFIER"]
    variantes = c["VARIANTE RÉGIONALE"]
    conf_gajaaga = c["À CONFIRMER AU GAJAAGA"]
    nonresolu = c["NON RÉSOLU"]
    new_candidats = sum(1 for (_,_,_,_,_,_,st,_,_) in ROWS if st in ("CANDIDAT À VÉRIFIER","À CONFIRMER AU GAJAAGA"))
    print("=== RAPPORT COMPTES ===")
    print(f"Notions examinees : {len(ROWS)}")
    print(f"Correspondances existantes (DÉJÀ PRÉSENT DANS LE CORPUS) : {present}")
    print(f"ATTESTÉ DOCUMENTAIREMENT : {attested}")
    print(f"CANDIDAT À VÉRIFIER : {candidats}")
    print(f"À CONFIRMER AU GAJAAGA : {conf_gajaaga}")
    print(f"VARIANTE RÉGIONALE : {variantes}")
    print(f"NON RÉSOLU : {nonresolu}")
    print(f"Nouveaux candidats (CANDIDAT + À CONFIRMER) : {new_candidats}")
    print(f"Formes documentees (ATTESTÉ + DÉJÀ PRÉSENT) : {attested + present}")
    print(f"Formes localement confirmees (ATTESTÉ) : {attested}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=f"Generation des livrables LOT 3 (oiseaux)")
    ap.add_argument("--check", action="store_true", help="Mode verification : aucune ecriture")
    ap.add_argument("--force", action="store_true", help="Autorise l'écrasement des fichiers existants")
    a = ap.parse_args()
    main(check=a.check, force=a.force)
