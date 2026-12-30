#!/usr/bin/env python3
# Generation des livrables LOT LOT 2 : insectes, arachnides et autres petites créatures - 100 notions.
# Fichiers de travail uniquement ; aucun fichier de corpus n'est modifie.
import csv, os, argparse, errno, stat
from collections import Counter

# Chemins relatifs robustes, calcules depuis ce fichier (research/lexicon/fauna/).
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("SONINKEGPT_ROOT") or os.path.abspath(os.path.join(HERE, "..", "..", ".."))
# Les livrables sont deposés dans le meme dossier que les scripts.
OUT = HERE


STATUSES = {"ATTESTÉ DOCUMENTAIREMENT","CANDIDAT À VÉRIFIER","VARIANTE RÉGIONALE","À CONFIRMER AU GAJAAGA","NON RÉSOLU","DÉJÀ PRÉSENT DANS LE CORPUS"}

# (n, francais, soninke, region, definition, source, statut, variantes_csv, note_non_resolu)
ROWS = [
(1,"Moustique","moxaane","non précisé","Moustique, petite mouche piquante.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","muxumuxaane",""),
(2,"Mouche","siyanŋe","non précisé","Mouche.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","Suwaane; Siyane; siyánŋè","Formes régionales (RES-0286/0287/0288) dans le corpus — à vérifier."),
(3,"Mouche domestique","","","","","NON RÉSOLU","","Pas de forme spécifique ; siyanŋe = mouche générique (non « domestique »)."),
(4,"Mouche bleue","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(5,"Moucheron","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(6,"Abeille","tulle","non précisé","Abeille.","Lot lexical T–W validé par le référent linguistique 2026-12-22; Source lexicale · RES-0300","CANDIDAT À VÉRIFIER","neene",""),
(7,"Abeille sauvage","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(8,"Guêpe","jaame","non précisé","Guêpe, frelon.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","bununbuna; bunanbuna",""),
(9,"Frelon","jaame","non précisé","Guêpe, frelon.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","",""),
(10,"Bourdon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(11,"Papillon","Moodillenme","non précisé","Papillon.","Source lexicale — à vérifier · RES-0278","CANDIDAT À VÉRIFIER","","Forme régionale à vérifier."),
(12,"Chenille","xuude","non précisé","Ver, chenille.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","bandanŋe",""),
(13,"Libellule","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(14,"Demoiselle (insecte)","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(15,"Cigale","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(16,"Criquet","buure","non précisé","Criquet, sauterelle.","Dictionnaire soninké.docx; Source lexicale · RES-0283","CANDIDAT À VÉRIFIER","",""),
(17,"Sauterelle","buure","non précisé","Criquet, sauterelle.","Dictionnaire soninké.docx; Source lexicale · RES-0283","CANDIDAT À VÉRIFIER","",""),
(18,"Locuste","","","","","NON RÉSOLU","","Pas de forme spécifique (buure = criquet/sauterelle générique)."),
(19,"Termite ailé","","","","","NON RÉSOLU","","Pas de forme spécifique ; xaase = termite générique (non « ailé »)."),
(20,"Fourmi volante","deebune","non précisé","Fourmi volante.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","",""),
(21,"Fourmi","Boroxonille","Gajaaga / Bakel","Fourmi.","Source lexicale — à vérifier · RES-0291","DÉJÀ PRÉSENT DANS LE CORPUS","xingiñe",""),
(22,"Fourmi noire","boroxonjile","non précisé","Fourmi noire dont la piqûre est douloureuse.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","",""),
(23,"Fourmi rouge","denŋeñe","non précisé","Fourmi rouge.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","Xingine",""),
(24,"Fourmi magnan","xingiñe","non précisé","Petite fourmi, fourmi magnant.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(25,"Termite","xaase","non précisé","Termite.","Dictionnaire soninké SIL/IPS L–Y; Source lexicale · RES-0293","CANDIDAT À VÉRIFIER","",""),
(26,"Blatte","","","","","NON RÉSOLU","","Pas de forme spécifique (cafard distinct)."),
(27,"Cafard","Suturan-fuune","Gajaaga / Bakel","Cafard.","Source lexicale — à vérifier · RES-0298","DÉJÀ PRÉSENT DANS LE CORPUS","",""),
(28,"Grillon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(29,"Criquet terrestre","","","","","NON RÉSOLU","","Pas de forme spécifique ; buure = criquet/sauterelle générique."),
(30,"Perce-oreille","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(31,"Punaise","Xiñinxiña","non précisé","Punaise de lit (forme attestée pour le sens spécifique).","Source lexicale — à vérifier · RES-0285","CANDIDAT À VÉRIFIER","","Sens attestée « punaise de lit » ; usage générique « punaise » à confirmer."),
(32,"Punaise de lit","Xiñinxiña","Gajaaga / Bakel","Punaise de lit.","Source lexicale — à vérifier · RES-0285","DÉJÀ PRÉSENT DANS LE CORPUS","",""),
(33,"Puce","danme","non précisé","Puce.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","feli; Felu",""),
(34,"Pou","duune","Gajaaga / Bakel","Pou (insecte parasite).","CNRS lexique des noms","CANDIDAT À VÉRIFIER","duuñe; dúuñè",""),
(35,"Morpion","fette","non précisé","Insecte parasite, morpion.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","",""),
(36,"Coléoptère","","","","","NON RÉSOLU","","Pas de forme générique (scarabée = coléoptère mais pas le terme général)."),
(37,"Scarabée","kanmenlenme","non précisé","Variété de scarabée (litt. « enfant de la pluie »).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","",""),
(38,"Bousier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(39,"Charançon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(40,"Coccinelle","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(41,"Araignée","Sanbamiraana","Gajaaga / Bakel","Araignée.","Source lexicale — à vérifier · RES-0280","DÉJÀ PRÉSENT DANS LE CORPUS","sanbameraana; Sambamirané","Sambamirané : attestation historique Faidherbe 1887 (domaine public, OCR à vérifier)."),
(42,"Grande araignée","Sanbamiraana","Gajaaga / Bakel","Araignée (forme générique ; distinction « grande » non documentée).","Source lexicale — à vérifier · RES-0280","À CONFIRMER AU GAJAAGA","","Distinction morphologique non attestée ; confirmer localement."),
(43,"Araignée sauteuse","Sanbamiraana","Gajaaga / Bakel","Araignée (forme générique ; « sauteuse » non documentée).","Source lexicale — à vérifier · RES-0280","À CONFIRMER AU GAJAAGA","","Distinction non attestée ; confirmer localement."),
(44,"Araignée venimeuse","Sanbamiraana","Gajaaga / Bakel","Araignée (forme générique ; « venimeuse » non documentée).","Source lexicale — à vérifier · RES-0280","À CONFIRMER AU GAJAAGA","","Distinction non attestée ; confirmer localement."),
(45,"Toile d'araignée","sanbameranjala","non précisé","Toile d'araignée.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","meranjala",""),
(46,"Scorpion","ñanto","Gajaaga / Bakel","Scorpion.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","",""),
(47,"Scorpion noir","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(48,"Scorpion jaune","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(49,"Tique","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(50,"Acarien","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(51,"Ver de terre","dugunoxo","non précisé","Ver de terre (appât pour pêche).","Validation directe du référent 2026-12-27 · RES-0736","CANDIDAT À VÉRIFIER","Ñiini-miselle","dugunoxo : sens précis « appât » ; distinguer de xude = ver générique."),
(52,"Ver intestinal","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(53,"Ver parasite","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(54,"Sangsue","ñece","non précisé","Sangsue (polysémie : brisure de mil / sangsue).","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Polysémie forte — sens « sangsue » à confirmer."),
(55,"Mille-pattes","ñantonsi","Gajaaga / Bakel","Scolopendre, mille-pattes venimeux à morsure douloureuse.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","tuŋuñiñe; Tugunuuñe",""),
(56,"Cent-pattes","","","","","NON RÉSOLU","","Pas de forme spécifique (distinct de mille-pattes)."),
(57,"Iule","tuŋuñiñe","non précisé","Iule, mille-pattes.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","tuñuuña",""),
(58,"Larve d'insecte","quudo","non précisé","Ver, larve.","CNRS lexique des noms","CANDIDAT À VÉRIFIER","",""),
(59,"Asticot","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(60,"Chenille processionnaire","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(61,"Escargot","Tanbaxodoone","Gajaaga / Bakel","Escargot.","Lot lexical T–W validé par le référent linguistique 2026-12-22; Source lexicale · RES-0302","CANDIDAT À VÉRIFIER","",""),
(62,"Limacine","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(63,"Coquille d'escargot","","","","","NON RÉSOLU","","Pas de forme spécifique. xaafura = moule/coquille d'huître (sens différent, exclu)."),
(64,"Œuf d'escargot","","","","","NON RÉSOLU","","Pas de forme spécifique ; tanbaxodoone = escargot (pas l'œuf)."),
(65,"Palourde","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(66,"Moule d'eau douce","xaafura","non précisé","Moule, coquille d'huître.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Sens « moule/coquille » proche ; à vérifier pour moule d'eau douce."),
(67,"Petite crevette","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(68,"Larve de moustique","","","","","NON RÉSOLU","","Pas de forme spécifique ; moxaane = moustique (pas la larve)."),
(69,"Têtard","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(70,"Petit crustacé aquatique","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(71,"Insecte piqueur","","","","","NON RÉSOLU","","Pas de nom générique d'insecte piqueur (bunu = piquer, verbe)."),
(72,"Insecte suceur de sang","","","","","NON RÉSOLU","","Pas de nom d'insecte ; bosi/boco/sugi = sucer (verbes)."),
(73,"Insecte destructeur des cultures","","","","","NON RÉSOLU","","Faux positifs : les hits sont « cultures pluviales/décrue » (agriculture), pas des insectes."),
(74,"Insecte du mil","","","","","NON RÉSOLU","","Faux positifs : natte/période/balle du mil, pas des insectes."),
(75,"Insecte du riz","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(76,"Insecte des réserves alimentaires","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(77,"Insecte du bois","","","","","NON RÉSOLU","","Faux positif : suwa = bois à brûler, pas un insecte."),
(78,"Insecte des vêtements","","","","","NON RÉSOLU","","Faux positifs : danpe/feeto = vêtements, pas des insectes."),
(79,"Insecte parasite des animaux","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(80,"Insecte parasite de l'être humain","","","","","NON RÉSOLU","","Faux positif : haadamarenme = être humain, pas un insecte."),
(81,"Aile d'insecte","kanpe","Gajaaga / Bakel","Aile (glosse « aile d'un oiseau » ; usage insecte à confirmer).","LGIDF CNRS lexique des noms; validation référent — lot 27","CANDIDAT À VÉRIFIER","kánpè",""),
(82,"Antenne","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(83,"Patte d'insecte","ta","Gajaaga / Bakel","Pied / patte (forme générique).","CNRS — transcription tonale · RES-0179","DÉJÀ PRÉSENT DANS LE CORPUS","kíttè",""),
(84,"Aiguillon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(85,"Dard","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(86,"Mandibule","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(87,"Carapace","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(88,"Œuf d'insecte","yelle","non précisé","Œuf (forme générique).","Glossaire Soninkara T-Z","CANDIDAT À VÉRIFIER","selinxabaane; yèllê","Glossaire + externes ; sens « œuf d'insecte » spécifique à confirmer."),
(89,"Chrysalide","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(90,"Mue d'insecte","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(91,"Piquer","bunu","non précisé","Piquer (insecte, épine).","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","sopi; sufa","sopi = piquer (serpent) ; sufa = piquer (scorpion, aiguille) — sens distincts."),
(92,"Mordre","xiñi","non précisé","Mordre qqch/qqn.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","qinyi; xiñindi",""),
(93,"Ramper","neenu","non précisé","Ramper.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","CANDIDAT À VÉRIFIER","xiiri",""),
(94,"Voler (pour un insecte)","kanpindi","non précisé","Voler (glosse « oiseau » ; usage insecte à confirmer).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","kanpi","kanpi = voler (dans l'air), validé référent mais glosse oiseau."),
(95,"Bourdonner","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(96,"Fourmiller","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(97,"Essaimer","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(98,"Tisser une toile","sonundi","Gajaaga / Bakel","Tisser, entrecroiser des fils.","Liste référent; Dictionnaire soninké g–k","CANDIDAT À VÉRIFIER","geesimiri; miri",""),
(99,"Se transformer en adulte","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(100,"Infestation d'insectes","","","","","NON RÉSOLU","","Pas de forme trouvée."),
]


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
    """Écriture sous HERE avec parcours sans symlink et remplacement atomique.

    Sur POSIX, chaque composant de HERE puis du parent de destination est ouvert
    relativement à un descripteur avec O_DIRECTORY|O_NOFOLLOW. Cela bloque les
    symlinks présents au moment de chaque ouverture.

    force=False utilise O_CREAT|O_EXCL : aucun fichier existant n'est tronqué.
    force=True écrit dans un fichier temporaire exclusif puis fait un replace
    relatif au répertoire parent. Le remplacement ne suit pas un symlink final
    et ne tronque pas un inode partagé par hardlink.

    LIMITE : les descripteurs ancrent les répertoires ouverts, mais POSIX ne
    garantit pas qu'un acteur concurrent ne déplacera/renommera pas un
    répertoire déjà ouvert hors de HERE. Aucune protection absolue contre un
    processus hostile ayant les droits de renommage n'est revendiquée.
    Le repli portable est moins fort et explicitement non atomique.
    """
    parent = os.path.dirname(os.path.abspath(abs_path))
    base = os.path.basename(abs_path)
    here_abs = os.path.abspath(HERE)
    real_parent = os.path.realpath(parent)
    if not (real_parent == here_abs or real_parent.startswith(here_abs + os.sep)):
        raise SystemExit(f"Garde-fou : destination réelle interdite hors de {here_abs} : {abs_path}")
    norm = os.path.realpath(abs_path).replace(os.sep, "/")
    for bad in ("/data/", "data/source", "data/candidates", "/audio", "/audios", "/.git"):
        if bad in norm:
            raise SystemExit(f"Garde-fou : destination protégée refusée ({bad}) : {abs_path}")

    dir_flags = os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC
    supported = getattr(os, "supports_dir_fd", set())
    has_dir_fd = (
        hasattr(os, "O_DIRECTORY") and hasattr(os, "O_NOFOLLOW")
        and hasattr(os, "O_CLOEXEC")
        and os.open in supported and os.stat in supported and os.rename in supported
    )
    if not has_dir_fd:
        # Repli portable : limite TOCTOU connue, aucune garantie atomique.
        if os.path.islink(abs_path):
            raise SystemExit(f"Garde-fou : lien symbolique refusé : {abs_path}")
        if os.path.exists(abs_path) and not force:
            raise SystemExit(f"Garde-fou : fichier existant sans --force : {abs_path}")
        with open(abs_path, "w", newline="\n", encoding="utf-8-sig") as f:
            wr = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
            wr.writerow(header)
            wr.writerows(rows)
        return

    fds = []
    temp_name = None
    cur_fd = None
    try:
        # Ancrer HERE depuis / et refuser les symlinks sur tous ses composants.
        cur_fd = os.open(os.sep, dir_flags)
        fds.append(cur_fd)
        for comp in (p for p in here_abs.split(os.sep) if p):
            nxt = os.open(comp, dir_flags, dir_fd=cur_fd)
            fds.append(nxt)
            cur_fd = nxt
        here_fd = cur_fd

        rel_parent = os.path.relpath(parent, here_abs)
        parts = [] if rel_parent == "." else rel_parent.split(os.sep)
        cur_fd = here_fd
        for comp in parts:
            if comp in ("", ".", ".."):
                raise SystemExit(f"Garde-fou : composant de chemin interdit : {comp!r}")
            nxt = os.open(comp, dir_flags, dir_fd=cur_fd)
            fds.append(nxt)
            cur_fd = nxt

        if not force:
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC
            try:
                fd = os.open(base, flags, 0o644, dir_fd=cur_fd)
            except OSError as e:
                if e.errno == errno.EEXIST:
                    raise SystemExit(f"Garde-fou : refus d'écraser sans --force : {base}")
                raise
            with os.fdopen(fd, "w", newline="\n", encoding="utf-8-sig") as f:
                wr = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
                wr.writerow(header)
                wr.writerows(rows)
            return

        # force=True : remplacer le nom final, sans tronquer l'ancien inode.
        try:
            existing = os.stat(base, dir_fd=cur_fd, follow_symlinks=False)
            if stat.S_ISLNK(existing.st_mode):
                raise SystemExit(f"Garde-fou : lien symbolique final refusé : {base}")
        except FileNotFoundError:
            pass

        fd = None
        for attempt in range(100):
            candidate = f".{base}.tmp-{os.getpid()}-{attempt}"
            try:
                fd = os.open(candidate,
                    os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC,
                    0o644, dir_fd=cur_fd)
                temp_name = candidate
                break
            except OSError as e:
                if e.errno != errno.EEXIST:
                    raise
        if fd is None:
            raise SystemExit(f"Garde-fou : impossible de créer un fichier temporaire pour {base}")

        with os.fdopen(fd, "w", newline="\n", encoding="utf-8-sig") as f:
            wr = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
            wr.writerow(header)
            wr.writerows(rows)
        os.rename(temp_name, base, src_dir_fd=cur_fd, dst_dir_fd=cur_fd)
        temp_name = None
    except SystemExit:
        raise
    except OSError as e:
        raise SystemExit(f"Garde-fou : écriture sécurisée refusée ({e}) : {abs_path}")
    finally:
        if temp_name is not None and cur_fd is not None:
            try:
                os.unlink(temp_name, dir_fd=cur_fd)
            except OSError:
                pass
        for fd in reversed(fds):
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
    - Parcours POSIX ancré sur des descripteurs et refus des symlinks à chaque
      ouverture ; force=False utilise O_EXCL ; force=True remplace atomiquement
      via un fichier temporaire. Limite documentée : un acteur concurrent ayant
      les droits peut déplacer un répertoire déjà ouvert hors de HERE.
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
    print(f"=== LOT 2 (insectes) : generation des livrables ===")
    print(f"Dossier de sortie : {OUT}")
    print(f"Mode : {'VERIFICATION (sans ecriture)' if check else 'ECRITURE'}")
    if check:
        prefix = "lot02_insectes"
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
    wcsv(os.path.join(OUT, "lot02_insectes_100.csv"),
         ["N°","Français","Soninke","Région","Définition","Source","Statut"],
         [[n,fr,sn,reg,d,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS],
         check=check, force=force)

    # 2. Variantes
    var_rows = [[n,fr,sn,var,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if var and var.strip()]
    wcsv(os.path.join(OUT, "lot02_insectes_variantes.csv"),
         ["N°","Français","Soninke principal","Variantes / formes alternatives","Source","Statut"],
         var_rows, check=check, force=force)

    # 3. Non résolus
    nr_rows = [[n,fr,note] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if st=="NON RÉSOLU"]
    wcsv(os.path.join(OUT, "lot02_insectes_non_resolus.csv"),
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
    print(f"Formes attestées documentairement (ATTESTÉ) : {attested}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=f"Generation des livrables LOT 2 (insectes)")
    ap.add_argument("--check", action="store_true", help="Mode verification : aucune ecriture")
    ap.add_argument("--force", action="store_true", help="Autorise l'écrasement des fichiers existants")
    a = ap.parse_args()
    main(check=a.check, force=a.force)
