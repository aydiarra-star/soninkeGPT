#!/usr/bin/env python3
# Generation des livrables LOT LOT 1 : animaux domestiques et elevation - 100 notions.
# Fichiers de travail uniquement ; aucun fichier de corpus n'est modifie.
import csv, os, argparse, errno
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
(3,"Taureau","gunbo","Gajaaga / Bakel","Taureau, mâle du bovin.","Dictionnaire soninké (Google Doc) g–k; Girier — lexique · RES-0196","CANDIDAT À VÉRIFIER","gundo",""),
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
(41,"Chien","wulle","Gajaaga / Bakel","Chien.","Girier — lexique · RES-0158; CNRS transcription · RES-0209","CANDIDAT À VÉRIFIER","wùllê",""),
(42,"Chienne","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(43,"Chiot","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(44,"Chat","muusine","Gajaaga / Bakel","Chat.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","muusuune",""),
(45,"Chatte","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(46,"Chaton","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(47,"Lapin domestique","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(48,"Cobaye","","","","","NON RÉSOLU","","0 hit — pas de forme trouvée."),
(49,"Pigeon domestique","boore","non précisé","Pigeon domestique / tourterelle.","Dictionnaire soninké.docx; makkaboore validé par référent — lot 27","CANDIDAT À VÉRIFIER","baxubaxu",""),
(50,"Tourterelle domestique","jaajinboore","Gajaaga / Bakel","Tourterelle domestique.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","janjinboore, boorinxulle",""),
(51,"Coq","ganma","Gajaaga / Bakel","Coq, oiseau mâle.","Dictionnaire soninké (Google Doc) g–k; Glossaire communautaire · RES-0307","CANDIDAT À VÉRIFIER","selinganma",""),
(52,"Poule","selinŋe","non précisé","Poule, poulet.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","selinyeere",""),
(53,"Poussin","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(54,"Poule pondeuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(55,"Poule couveuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(56,"Canard","wandalle","non précisé","Canard.","Dictionnaire soninké SIL/IPS L–Y; Source lexicale régionale · RES-0245","CANDIDAT À VÉRIFIER","",""),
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
(82,"Enclos","galle","Gajaaga / Bakel","Enclos, enclos à bétail.","Dictionnaire soninké (Google Doc) g–k; Glossaire Soninkara · RES-0304","CANDIDAT À VÉRIFIER","sangallé",""),
(83,"Berger","nagaana","Gajaaga / Bakel","Berger.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","nagaanaana",""),
(84,"Éleveur","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(85,"Traire","xamu","Gajaaga / Bakel","Traire.","Lot lexical L57–L70 fourni par le référent — 2026-12-19","CANDIDAT À VÉRIFIER","xamundi",""),
(86,"Faire paître","nagaani","Gajaaga / Bakel","Faire paître, garder les troupeaux.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","samandi",""),
(87,"Abreuver","minindi","non précisé","Arroser, abreuver, tremper.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(88,"Nourrir les animaux","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(89,"Attacher un animal","bori","non précisé","Attacher.","Glossaire Soninkara/Hadiya Wagué","À CONFIRMER AU GAJAAGA","","Glossaire uniquement — pas d'attestation locale Gajaaga."),
(90,"Garder un troupeau","nagaani","Gajaaga / Bakel","Garder les troupeaux (voir notion 86).","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(91,"Patte","ta","Gajaaga / Bakel","Pied / patte.","CNRS — transcription tonale · RES-0179","DÉJÀ PRÉSENT DANS LE CORPUS","kíttè (main/patte)",""),
(92,"Sabot","kopobe","Gajaaga / Bakel","Sabot.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","kolobe, korobinse",""),
(93,"Museau","ñuuñu","Gajaaga / Bakel","Mufle, museau.","Dictionnaire soninké SIL/IPS L–Y; glossaire_communautaire_web","CANDIDAT À VÉRIFIER","",""),
(94,"Queue","qoqqe","non précisé","Queue d'un animal.","CNRS lexique des noms; Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","xoqe",""),
(95,"Crinière","jigijikke","Gajaaga / Bakel","Crinière.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","saafo",""),
(96,"Peau animale","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(97,"Corne","benne","Gajaaga / Bakel","Corne d'un animal à cornes.","Dictionnaire soninké.docx; CNRS · RES-0167","DÉJÀ PRÉSENT DANS LE CORPUS","bènne",""),
(98,"Mamelle","konbe","Gajaaga / Bakel","Sein, mamelle, tétine.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","konbo",""),
(99,"Maladie animale","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(100,"Parasite animal","","","","","NON RÉSOLU","","Pas de forme spécifique."),
]

STATUSES = {"ATTESTÉ DOCUMENTAIREMENT","CANDIDAT À VÉRIFIER","VARIANTE RÉGIONALE","À CONFIRMER AU GAJAAGA","NON RÉSOLU","DÉJÀ PRÉSENT DANS LE CORPUS"}


# ------------------------------------------------------------------
# Sécurité des écritures (audit 6, renforcée)
# ------------------------------------------------------------------

# ------------------------------------------------------------------
# Sécurité des écritures (audit 7, protection TOCTOU démontrée)
# ------------------------------------------------------------------
def _resolve_dest(path):
    """Résoudre le chemin réel (realpath) et détecter les liens symboliques.

    Examine **chaque composant** du chemin (pas seulement le dernier) : si un
    sous-élément est un symlink, sa destination réelle doit rester sous HERE.
    Retourne (real_path, via_symlink_outside_here).
    """
    abs_path = os.path.abspath(path)
    here_abs = os.path.abspath(HERE)
    real_path = os.path.realpath(abs_path)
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


def _open_dest_secure(abs_path, header, rows, force):
    """Ouvrir la destination pour écriture, parcours TOCTOU-protégé (audit 7).

    Démarche (Unix/Linux avec dir_fd — protection TOCTOU **démontrée**) :
      1. Ouvrir le répertoire de départ **HERE** (descripteur de confiance) avec
         O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC : HERE lui-même ne peut pas être un
         symlink échappant.
      2. **Parcourir chaque composant** du chemin relatif à partir de ce dir_fd,
         composant par composant :
           - pour chaque répertoire intermédiaire : openat(dir_fd, composant,
             O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC). O_NOFOLLOW refuse si le composant
             est un symlink ; O_DIRECTORY refuse si ce n'est pas un répertoire.
           - chaque nouveau dir_fd remplace le précédent (descendance sécurisée).
      3. Pour le **dernier composant** (le fichier final) :
           - force=False : O_CREAT|O_EXCL (sans O_TRUNC) — création exclusive ;
             refuse d'écraser un fichier existant (échec EEXIST).
           - force=True  : traitement explicite de l'écrasement : si le fichier
             existe déjà (openat O_RDONLY testé via dir_fd), on exige qu'il ne soit
             pas un symlink, puis on ouvre O_CREAT|O_TRUNC|O_WRONLY|O_NOFOLLOW.
             Si le fichier est un symlink, refus (O_NOFOLLOW bloque l'ouverture).
         L'ouverture du fichier final est **relative au dir_fd** du répertoire
         parent : aucune ré-ouverture du chemin par son nom, donc aucune course
         TOCTOU sur les composants déjà vérifiés.

    Si dir_fd/O_DIRECTORY/O_NOFOLLOW ne sont pas disponibles (plateformes
    limitées), repli portable **documenté comme NON atomique** : vérification
    realpath + islink avant open(), avec **limite TOCTOU explicitement signalée**
    et **aucune garantie d'atomicité** prétendue sur ces plateformes.
    """
    parent = os.path.dirname(abs_path)
    base = os.path.basename(abs_path)
    here_abs = os.path.abspath(HERE)
    norm = os.path.realpath(abs_path).replace(os.sep, "/")

    # Garde-fou : répertoire parent réel doit être HERE lui-même ou un sous-dossier de HERE
    real_parent = os.path.realpath(parent)
    if not (real_parent == here_abs or real_parent.startswith(here_abs + os.sep)):
        raise SystemExit(f"Garde-fou : destination réelle interdite hors de {here_abs} : {abs_path}")
    for bad in ("/data/", "data/source", "data/candidates", "/audio", "/audios", "/.git"):
        if bad in norm:
            raise SystemExit(f"Garde-fou : destination réelle protégée refusée ({bad}) : {abs_path}")

    has_dir_fd = (hasattr(os, "open") and hasattr(os, "O_DIRECTORY")
                   and hasattr(os, "O_NOFOLLOW") and hasattr(os, "O_CLOEXEC"))
    if not has_dir_fd:
        # Repli portable NON atomique — limite TOCTOU explicitement documentée,
        # aucune garantie d'atomicité prétendue.
        if os.path.exists(abs_path) and not force:
            raise SystemExit(f"Garde-fou : refus d'écraser le fichier existant sans autorisation (--force) : {abs_path}")
        if os.path.islink(abs_path):
            raise SystemExit(f"Garde-fou : lien symbolique refusé sur la destination (sans dir_fd) : {abs_path}")
        with open(abs_path, "w", newline="\n", encoding="utf-8-sig") as f:
            wr = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
            wr.writerow(header)
            wr.writerows(rows)
        return

    # --- Ouverture sécurisée : départ de HERE (dir_fd de confiance) ---
    try:
        root_fd = os.open(here_abs, os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC)
    except OSError as e:
        raise SystemExit(f"Garde-fou : ouverture du répertoire de départ refusée ({e}) : {here_abs}")
    fds = [root_fd]  # pile des descripteurs ouverts (fermeture unique à la fin)
    try:
        # Chemin relatif à HERE : le parent doit être sous HERE.
        rel = os.path.relpath(parent, here_abs)
        parts = rel.split(os.sep) if rel != "." else []
        cur_fd = root_fd
        # Parcourir chaque composant intermédiaire avec O_DIRECTORY|O_NOFOLLOW.
        try:
            for comp in parts:
                new_fd = os.open(comp, os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=cur_fd)
                fds.append(new_fd)
                cur_fd = new_fd
        except OSError as e:
            raise SystemExit(f"Garde-fou : parcours répertoire intermédiaire refusé ({e}) : {'/'.join(parts)}")
        # Dernier composant : création exclusive (force=False) ou écrasement contrôlé (force=True).
        try:
            if force:
                # Écrasement explicite : vérifier que le fichier n'est pas un symlink,
                # puis ouvrir O_CREAT|O_TRUNC|O_NOFOLLOW. O_NOFOLLOW bloque si symlink.
                try:
                    test_fd = os.open(base, os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=cur_fd)
                    os.close(test_fd)
                except FileNotFoundError:
                    pass  # fichier absent : création propre
                except OSError as e:
                    raise SystemExit(f"Garde-fou : écrasement refusé ({e}) : {base}")
                flags = os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW | os.O_CLOEXEC
            else:
                # force=False : création exclusive, sans O_TRUNC. Échec si existe.
                flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC
            try:
                fd = os.open(base, flags, 0o644, dir_fd=cur_fd)
            except OSError as e:
                if not force and e.errno == errno.EEXIST:
                    raise SystemExit(f"Garde-fou : refus d'écraser le fichier existant sans --force : {base}")
                raise SystemExit(f"Garde-fou : ouverture destination refusée ({e}) : {base}")
            try:
                with os.fdopen(fd, "w", newline="\n", encoding="utf-8-sig") as f:
                    wr = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
                    wr.writerow(header)
                    wr.writerows(rows)
            except Exception:
                os.close(fd)
                raise
        finally:
            pass
    finally:
        for fd in fds:
            try:
                os.close(fd)
            except OSError:
                pass


def wcsv(path, header, rows, check=False, force=False):
    """Écrire un CSV de livrable, avec garde-fous stricts (audit 7).

    - Mode vérification (check=True) : aucune écriture, simulation + cohérence.
    - Écriture autorisée UNIQUEMENT sous HERE (research/lexicon/fauna/), vérifiée
      via realpath (liens symboliques intermédiaires détectés sur chaque composant).
    - Refus des liens symboliques conduisant hors de HERE (y compris répertoires
      intermédiaires).
    - Interdiction d'écrire dans data/, les audios et les autres dossiers du projet.
    - Ouverture TOCTOU-protégée (audit 7) : départ d'un descripteur de répertoire
      de confiance (HERE), parcours **chaque composant** avec dir_fd/O_DIRECTORY/
      O_NOFOLLOW ; pour force=False, O_CREAT|O_EXCL sans O_TRUNC (création
      exclusive) ; pour force=True, écrasement explicite (O_CREAT|O_TRUNC après
      vérification O_NOFOLLOW du fichier existant).
    - Ne jamais écraser un fichier existant sans autorisation explicite (force=True).
    """
    abs_path = os.path.abspath(path)
    real_path, via_symlink_out = _resolve_dest(abs_path)
    here_abs = os.path.abspath(HERE)
    norm = real_path.replace(os.sep, "/")
    # Garde-fou A : lien symbolique intermédiaire conduisant hors de HERE
    if via_symlink_out:
        raise SystemExit(f"Garde-fou : lien symbolique refusé hors de {here_abs} : {path}")
    # Garde-fou B : destination réelle hors du dossier de livrables HERE
    if not real_path.startswith(here_abs + os.sep):
        raise SystemExit(f"Garde-fou : destination réelle interdite hors de {here_abs} : {path} (réel={real_path})")
    # Garde-fou C : dossiers protégés interdits
    for bad in ("/data/", "data/source", "data/candidates", "/audio", "/audios", "/.git"):
        if bad in norm:
            raise SystemExit(f"Garde-fou : destination réelle protégée refusée ({bad}) : {path}")
    if check:
        print(f"  [check] {os.path.basename(path)} : {len(rows)} lignes (aucune écriture)")
        return
    _open_dest_secure(abs_path, header, rows, force)
    print(f"  [écrit] {os.path.basename(path)} : {len(rows)} lignes")


EXP_HEADER_MAIN = ["N°","Français","Soninke","Région","Définition","Source","Statut"]
EXP_HEADER_VAR = ["N°","Français","Soninke principal","Variantes / formes alternatives","Source","Statut"]
EXP_HEADER_NR = ["N°","Français","Note / piste d'élicitation"]


def _read_csv(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f, delimiter=";"))


def verifier_csv_disque(prefix):
    """Vérification RÉELLE des CSV présents sur disque (mode --check, sans écriture).

    Compare les CSV sur disque avec les données attendues (construites depuis ROWS).
    Détecte : CSV absent, colonnes incorrectes, lignes manquantes, doublons,
    écarts de contenu, variantes incohérentes, non-résolus incohérents, comptes.
    Ne prétend PAS avoir vérifié un CSV absent.
    """
    errs = []
    main_p = os.path.join(HERE, prefix + "_100.csv")
    var_p = os.path.join(HERE, prefix + "_variantes.csv")
    nr_p = os.path.join(HERE, prefix + "_non_resolus.csv")

    exp_main = [[n, fr, sn, reg, d, src, st] for (n, fr, sn, reg, d, src, st, var, note) in ROWS]
    exp_var = [[n, fr, sn, var, src, st] for (n, fr, sn, reg, d, src, st, var, note) in ROWS if var and var.strip()]
    exp_nr = [[n, fr, note] for (n, fr, sn, reg, d, src, st, var, note) in ROWS if st == "NON RÉSOLU"]

    from collections import Counter as _C
    exp_stat = _C(st for (_, _, _, _, _, _, st, _, _) in ROWS)

    def compare(path, exp_rows, exp_header, label):
        if not os.path.exists(path):
            errs.append(f"[{label}] CSV attendu ABSENT sur disque : {os.path.basename(path)} (non vérifié)")
            return
        try:
            rows = _read_csv(path)
        except Exception as e:
            errs.append(f"[{label}] CSV ILLISIBLE : {os.path.basename(path)} : {e}")
            return
        with open(path, newline="", encoding="utf-8-sig") as f:
            header = next(csv.reader(f, delimiter=";"))
        if header != exp_header:
            errs.append(f"[{label}] colonnes incorrectes : attendu {exp_header}, trouvé {header}")
        ids = [r.get("N°") for r in rows]
        if len(ids) != len(set(ids)):
            dupes = [x for x in set(ids) if ids.count(x) > 1]
            errs.append(f"[{label}] doublons de N° : {dupes}")
        exp_ids = {str(r[0]) for r in exp_rows}
        got_ids = set(ids)
        missing = exp_ids - got_ids
        if missing:
            errs.append(f"[{label}] lignes manquantes (N°) : {sorted(missing)}")
        extra = got_ids - exp_ids
        if extra:
            errs.append(f"[{label}] N° non attendus : {sorted(extra)}")
        got_by_id = {r.get("N°"): r for r in rows}
        for r in exp_rows:
            gid = str(r[0])
            g = got_by_id.get(gid)
            if g is None:
                continue
            for ci, col in enumerate(exp_header):
                exp_val = str(r[ci]) if ci < len(r) else ""
                got_val = g.get(col, "")
                if exp_val != got_val:
                    errs.append(f"[{label}] N°{gid} écart colonne '{col}' : attendu {exp_val!r}, trouvé {got_val!r}")

    compare(main_p, exp_main, EXP_HEADER_MAIN, "principal")
    compare(var_p, exp_var, EXP_HEADER_VAR, "variantes")
    compare(nr_p, exp_nr, EXP_HEADER_NR, "non_resolus")

    if os.path.exists(main_p) and os.path.exists(var_p):
        main_rows = _read_csv(main_p)
        var_rows = _read_csv(var_p)
        main_by_id = {r["N°"]: r for r in main_rows}
        for r in var_rows:
            gid = r["N°"]
            if gid not in main_by_id:
                errs.append(f"[variantes] N°{gid} : variante sans forme principale correspondante")
                continue
            if r["Soninke principal"].strip().lower() != main_by_id[gid]["Soninke"].strip().lower():
                errs.append(f"[variantes] N°{gid} : 'Soninke principal' incohérent avec le principal")
            if r["Statut"] != main_by_id[gid]["Statut"]:
                errs.append(f"[variantes] N°{gid} : statut variante incohérent")

    if os.path.exists(main_p) and os.path.exists(nr_p):
        main_rows = _read_csv(main_p)
        nr_rows = _read_csv(nr_p)
        nr_expected = {r["N°"] for r in main_rows if r["Statut"] == "NON RÉSOLU"}
        nr_got = {r["N°"] for r in nr_rows}
        if nr_expected != nr_got:
            errs.append(f"[non_resolus] incohérent : attendu {sorted(nr_expected)}, trouvé {sorted(nr_got)}")

    if os.path.exists(main_p):
        main_rows = _read_csv(main_p)
        got_stat = _C(r["Statut"] for r in main_rows)
        for st, cnt in exp_stat.items():
            if got_stat.get(st, 0) != cnt:
                errs.append(f"[comptes] statut {st} : attendu {cnt}, trouvé {got_stat.get(st, 0)}")

    return errs

def main(check=False, force=False):
    print(f"=== LOT 1 (animaux/elevage) : generation des livrables ===")
    print(f"Dossier de sortie : {OUT}")
    print(f"Mode : {'VERIFICATION (sans ecriture)' if check else 'ECRITURE'}")
    if check:
        prefix = "lot01_animaux_elevage"
        errs = verifier_csv_disque(prefix)
        print("  [cohérence] vérification RÉELLE des CSV sur disque (sans écriture) :")
        if errs:
            for e in errs:
                print(f"    ERREUR : {e}")
            raise SystemExit(f"Garde-fou : incohérence des CSV ({len(errs)} erreur(s))")
        else:
            print("    OK : CSV présents, colonnes, contenu, variantes, non-résolus et comptes cohérents")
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
