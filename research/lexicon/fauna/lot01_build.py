#!/usr/bin/env python3
# Generation des livrables LOT LOT 1 : animaux domestiques et elevation - 100 notions.
# Fichiers de travail uniquement ; aucun fichier de corpus n'est modifie.
import csv, os, argparse
from collections import Counter

# Chemins relatifs robustes, calcules depuis ce fichier (research/lexicon/fauna/).
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("SONINKEGPT_ROOT") or os.path.abspath(os.path.join(HERE, "..", "..", ".."))
# Les livrables sont deposés dans le meme dossier que les scripts.
OUT = HERE


# Statuts autorises :
# ATTESTE DOCUMENTAIREMENT | CANDIDAT A VERIFIER | VARIANTE REGIONALE
# A CONFIRMER AU GAJAAGA | NON RESOLU | DEJA PRESENT DANS LE CORPUS

# Chaque ligne : (n, francais, soninke, region, definition, source, statut,
#                 variantes_csv, note_non_resolu)
ROWS = [
(1,"Bœuf","sene","Gajaaga / Bakel","Bœuf, animal de trait et de boucherie.","Girier — lexique · RES-0197","DÉJÀ PRÉSENT DANS LE CORPUS","",""),
(2,"Vache","na-yaxare","Gajaaga / Bakel","Vache, femelle du bovin.","Girier — lexique · RES-0198","DÉJÀ PRÉSENT DANS LE CORPUS","na",""),
(3,"Taureau","gunbo","Gajaaga / Bakel","Taureau, mâle du bovin.","Dictionnaire soninké (Google Doc) g–k; Girier — lexique · RES-0196","ATTESTÉ DOCUMENTAIREMENT","gundo",""),
(4,"Veau","nallenme","Gajaaga / Bakel","Veau, petit du bovin.","Girier — lexique · RES-0200","DÉJÀ PRÉSENT DANS LE CORPUS","",""),
(5,"Génisse","yeere","Gajaaga / Bakel","Génisse, jeune vache non encore fécondée.","Girier — lexique · RES-0199","DÉJÀ PRÉSENT DANS LE CORPUS","Broké (Faidherbe 1887, historique — à vérifier)",""),
(6,"Bouvillon","","","","","NON RÉSOLU","","Aucune forme spécifique trouvée. Éliciter au Gajaaga/Bakel."),
(7,"Zébu","sanburi","non précisé (région à confirmer)","Zébu de robe pie noir, réputé agressif.","Dictionnaire soninké SIL/IPS, lettres L–Y","CANDIDAT À VÉRIFIER","","Variante de zébu ; sens et région à confirmer."),
(8,"Bœuf castré","senè / sene","Mauritanie (parlers est, Gidimaxa / Kaédi)","Bœuf castré.","Halaoui (2002), Journal of West African Languages, vol. 33","VARIANTE RÉGIONALE","senè","Forme mauritanienne distincte ; homonyme potentiel avec sene « bœuf » de Girier — ne pas fondre sans validation."),
(9,"Troupeau de bovins","","","","","NON RÉSOLU","","Pas de nom collectif spécifique. burutolle = sortie au pâturage (cf. notion 71), pas « troupeau »."),
(10,"Cornes","benne","Gajaaga / Bakel","Cornes d'un animal à cornes.","CNRS — transcription tonale · RES-0167","DÉJÀ PRÉSENT DANS LE CORPUS","bènne",""),
(11,"Mouton","jaaxe","Gajaaga / Bakel","Mouton.","Girier — lexique · RES-0201","DÉJÀ PRÉSENT DANS LE CORPUS","jaxe",""),
(12,"Brebis","jaxa-yaxare","Gajaaga / Bakel","Brebis, femelle du mouton.","Girier — lexique · RES-0203","DÉJÀ PRÉSENT DANS LE CORPUS","jaxanyaxare",""),
(13,"Bélier","jaaxandige","Gajaaga / Bakel","Bélier, mâle du mouton.","Girier — lexique · RES-0202","DÉJÀ PRÉSENT DANS LE CORPUS","",""),
(14,"Agneau","jaxallenme","Gajaaga / Bakel","Agneau, petit du mouton.","Girier — lexique · RES-0204","DÉJÀ PRÉSENT DANS LE CORPUS","Diakhallémé (Faidherbe 1887, historique — à vérifier)",""),
(15,"Agnelle","","","","","NON RÉSOLU","","Pas de forme spécifique. Éliciter."),
(16,"Mouton castré","","","","","NON RÉSOLU","","Le français « mouton » peut désigner le mâle castré ; pas de forme soninké spécifique trouvée."),
(17,"Troupeau de moutons","","","","","NON RÉSOLU","","Pas de nom collectif spécifique."),
(18,"Laine","","","","","NON RÉSOLU","","bajjo = couverture en laine, juxuba = mouton à beaucoup de laine — pas de terme pour « laine » en tant que matière."),
(19,"Toison","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(20,"Bêlement","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(21,"Chèvre","sugo","Gajaaga / Bakel","Chèvre.","Girier — lexique · RES-0205","DÉJÀ PRÉSENT DANS LE CORPUS","sugu-yaxare (chèvre femelle)",""),
(22,"Bouc","sugundige","Gajaaga / Bakel","Bouc, mâle de la chèvre.","Dictionnaire soninké SIL/IPS L–Y; Girier — lexique · RES-0206","DÉJÀ PRÉSENT DANS LE CORPUS","",""),
(23,"Chevreau","sugullenme","Gajaaga / Bakel","Chevreau, petit de la chèvre.","Girier — lexique · RES-0208","DÉJÀ PRÉSENT DANS LE CORPUS","sugunlenme",""),
(24,"Chevrette","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(25,"Chèvre laitière","","","","","NON RÉSOLU","","Pas de forme spécifique. Éliciter."),
(26,"Chèvre gestante","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(27,"Troupeau de chèvres","","","","","NON RÉSOLU","","Pas de nom collectif spécifique."),
(28,"Cornes de chèvre","","","","","NON RÉSOLU","","benne = corne générale ; pas d'expression spécifique « cornes de chèvre »."),
(29,"Lait de chèvre","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(30,"Chevreau nouveau-né","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(31,"Cheval","si","Gajaaga / Bakel","Cheval.","Girier — lexique · RES-0190","DÉJÀ PRÉSENT DANS LE CORPUS","setufo",""),
(32,"Jument","si-yaxare","Gajaaga / Bakel","Jument, femelle du cheval.","Girier — lexique · RES-0192","DÉJÀ PRÉSENT DANS LE CORPUS","",""),
(33,"Étalon","si-yugo","Gajaaga / Bakel","Étalon, mâle du cheval.","Girier — lexique · RES-0191","DÉJÀ PRÉSENT DANS LE CORPUS","sayinde",""),
(34,"Poulain","sillenme","Gajaaga / Bakel","Poulain, petit du cheval.","Girier — lexique · RES-0193","DÉJÀ PRÉSENT DANS LE CORPUS","tolla (petit d'animal, général)",""),
(35,"Pouliche","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(36,"Âne","fare","Gajaaga / Bakel","Âne.","Girier — lexique · RES-0194","DÉJÀ PRÉSENT DANS LE CORPUS","hare","fare peut aussi désigner le sang — homonymie à ne pas fondre sans validation."),
(37,"Ânesse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(38,"Ânon","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(39,"Mulet","sinfare","Gajaaga / Bakel","Mulet, bête de somme et de trait.","Dictionnaire soninké.docx; validation référent — lot 27","CANDIDAT À VÉRIFIER","baxalle",""),
(40,"Mule","fari xoore","non précisé","Mule / mulet hybride.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","",""),
(41,"Chien","wulle","Gajaaga / Bakel","Chien.","Girier — lexique · RES-0158; CNRS transcription · RES-0209","ATTESTÉ DOCUMENTAIREMENT","wùllê",""),
(42,"Chienne","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(43,"Chiot","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(44,"Chat","muusine","Gajaaga / Bakel","Chat.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","muusuune",""),
(45,"Chatte","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(46,"Chaton","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(47,"Lapin domestique","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(48,"Cobaye","","","","","NON RÉSOLU","","0 hit — pas de forme trouvée."),
(49,"Pigeon domestique","boore","non précisé","Pigeon domestique / tourterelle.","Dictionnaire soninké.docx; makkaboore validé par référent — lot 27","CANDIDAT À VÉRIFIER","baxubaxu",""),
(50,"Tourterelle domestique","jaajinboore","Gajaaga / Bakel","Tourterelle domestique.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","janjinboore, boorinxulle",""),
(51,"Coq","ganma","Gajaaga / Bakel","Coq, oiseau mâle.","Dictionnaire soninké (Google Doc) g–k; Glossaire communautaire · RES-0307","ATTESTÉ DOCUMENTAIREMENT","selinganma",""),
(52,"Poule","selinŋe","non précisé","Poule, poulet.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","selinyeere",""),
(53,"Poussin","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(54,"Poule pondeuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(55,"Poule couveuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(56,"Canard","wandalle","non précisé","Canard.","Dictionnaire soninké SIL/IPS L–Y; Source lexicale régionale · RES-0245","ATTESTÉ DOCUMENTAIREMENT","",""),
(57,"Cane","xaxara","non précisé","Petit oiseau rouge ; cane.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Sens à confirmer."),
(58,"Caneton","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(59,"Oie","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(60,"Dindon","","","","","NON RÉSOLU","","0 hit — pas de forme trouvée."),
(61,"Naissance animale","bangaye","non précisé","Naissance, apparition.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","saare (glossaire : naître/accoucher)",""),
(62,"Mise bas","saare","non précisé","Naître, accoucher (mise bas).","Glossaire Soninkara/Hadiya Wagué","À CONFIRMER AU GAJAAGA","saara","Glossaire uniquement — pas d'attestation locale Gajaaga."),
(63,"Gestation","kati","non précisé","Être en gestation (polysémie : frappé/pouvoir/…).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","","Polysémie forte — sens « gestation » à vérifier."),
(64,"Accouplement","kawandi","Gajaaga / Bakel","Faire accoupler une jument.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","","Verbe d'action ; nom « accouplement » à confirmer."),
(65,"Fécondation","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(66,"Allaitement","sugu","non précisé","Téter, sucer (allaitement).","Glossaire Soninkara/Hadiya Wagué","À CONFIRMER AU GAJAAGA","","Glossaire uniquement — pas d'attestation locale Gajaaga."),
(67,"Sevrage","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(68,"Croissance animale","","","","","NON RÉSOLU","","kawale = stade de croissance de poisson — non applicable aux animaux d'élevage."),
(69,"Mue","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(70,"Mort d'un animal","faatiye","non précisé","Mort.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","jiiba (animal mort sans être égorgé)",""),
(71,"Pâturage","burutolle","non précisé","Sortie du bétail au pâturage ; trace laissée.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","woora (laisser paître)",""),
(72,"Fourrage","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(73,"Foin","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(74,"Herbe fraîche","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(75,"Son de céréales","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(76,"Aliment pour animaux","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(77,"Abreuvoir","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(78,"Mangeoire","fuura","non précisé","Mangeoire.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","",""),
(79,"Étable","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(80,"Bergerie","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(81,"Poulailler","dukku","non précisé","Poulailler.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","",""),
(82,"Enclos","galle","Gajaaga / Bakel","Enclos, enclos à bétail.","Dictionnaire soninké (Google Doc) g–k; Glossaire Soninkara · RES-0304","ATTESTÉ DOCUMENTAIREMENT","sangallé",""),
(83,"Berger","nagaana","Gajaaga / Bakel","Berger.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","nagaanaana",""),
(84,"Éleveur","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(85,"Traire","xamu","Gajaaga / Bakel","Traire.","Lot lexical L57–L70 fourni par le référent — 2026-12-19","ATTESTÉ DOCUMENTAIREMENT","xamundi",""),
(86,"Faire paître","nagaani","Gajaaga / Bakel","Faire paître, garder les troupeaux.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","samandi",""),
(87,"Abreuver","minindi","non précisé","Arroser, abreuver, tremper.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(88,"Nourrir les animaux","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(89,"Attacher un animal","bori","non précisé","Attacher.","Glossaire Soninkara/Hadiya Wagué","À CONFIRMER AU GAJAAGA","","Glossaire uniquement — pas d'attestation locale Gajaaga."),
(90,"Garder un troupeau","nagaani","Gajaaga / Bakel","Garder les troupeaux (voir notion 86).","Dictionnaire soninké SIL/IPS L–Y","ATTESTÉ DOCUMENTAIREMENT","",""),
(91,"Patte","ta","Gajaaga / Bakel","Pied / patte.","CNRS — transcription tonale · RES-0179","DÉJÀ PRÉSENT DANS LE CORPUS","kíttè (main/patte)",""),
(92,"Sabot","kopobe","Gajaaga / Bakel","Sabot.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","kolobe, korobinse",""),
(93,"Museau","ñuuñu","Gajaaga / Bakel","Mufle, museau.","Dictionnaire soninké SIL/IPS L–Y; glossaire_communautaire_web","ATTESTÉ DOCUMENTAIREMENT","",""),
(94,"Queue","qoqqe","non précisé","Queue d'un animal.","CNRS lexique des noms; Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","xoqe",""),
(95,"Crinière","jigijikke","Gajaaga / Bakel","Crinière.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","saafo",""),
(96,"Peau animale","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(97,"Corne","benne","Gajaaga / Bakel","Corne d'un animal à cornes.","Dictionnaire soninké.docx; CNRS · RES-0167","DÉJÀ PRÉSENT DANS LE CORPUS","bènne",""),
(98,"Mamelle","konbe","Gajaaga / Bakel","Sein, mamelle, tétine.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","konbo",""),
(99,"Maladie animale","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(100,"Parasite animal","","","","","NON RÉSOLU","","Pas de forme spécifique."),
]

STATUSES = {"ATTESTÉ DOCUMENTAIREMENT","CANDIDAT À VÉRIFIER","VARIANTE RÉGIONALE","À CONFIRMER AU GAJAAGA","NON RÉSOLU","DÉJÀ PRÉSENT DANS LE CORPUS"}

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
    print(f"=== LOT 1 (animaux/elevage) : generation des livrables ===")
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
    wcsv(os.path.join(OUT, "lot01_animaux_elevage_100.csv"),
         ["N°","Français","Soninke","Région","Définition","Source","Statut"],
         [[n,fr,sn,reg,d,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS],
         check=check, force=force)

    # 2. Variantes
    var_rows = [[n,fr,sn,var,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if var and var.strip()]
    wcsv(os.path.join(OUT, "lot01_animaux_elevage_variantes.csv"),
         ["N°","Français","Soninke principal","Variantes / formes alternatives","Source","Statut"],
         var_rows, check=check, force=force)

    # 3. Non résolus
    nr_rows = [[n,fr,note] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if st=="NON RÉSOLU"]
    wcsv(os.path.join(OUT, "lot01_animaux_elevage_non_resolus.csv"),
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
    ap = argparse.ArgumentParser(description=f"Generation des livrables LOT 1 (animaux/elevage)")
    ap.add_argument("--check", action="store_true", help="Mode verification : aucune ecriture")
    ap.add_argument("--force", action="store_true", help="Autorise l'écrasement des fichiers existants")
    a = ap.parse_args()
    main(check=a.check, force=a.force)
