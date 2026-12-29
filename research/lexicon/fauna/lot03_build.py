#!/usr/bin/env python3
# Generation des livrables LOT LOT 3 : oiseaux et especes aviaires - 100 notions.
# Fichiers de travail uniquement ; aucun fichier de corpus n'est modifie.
import csv, os, argparse, errno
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
(2,"Coq","ganma","Gajaaga / Bakel","Coq, oiseau mâle.","Dictionnaire soninké (Google Doc) g–k; Glossaire communautaire · RES-0307","CANDIDAT À VÉRIFIER","selinganma","dikidiki = marcher comme un coq (verbe, sens distinct)."),
(3,"Poussin","","","","","NON RÉSOLU","","Pas de forme spécifique ; selinŋe = poule/poulet générique (pas le petit)."),
(4,"Poule pondeuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(5,"Poule couveuse","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(6,"Poulet","selinŋe","non précisé","Poule, poulet.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","donga = gésier (poulet), jobi-jobi = manger (poulet) — sens distincts."),
(7,"Pintade","kengele","Gajaaga / Bakel","Pintade.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","kenne; bedere",""),
(8,"Pintadeau","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(9,"Canard","Wandalle","Gajaaga / Bakel","Canard.","Lot lexical T–W validé par le référent linguistique 2026-12-22; Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","kokoone; korolle","kokoone = canard casqué ; korolle = variété de canard."),
(10,"Cane","xaxara","non précisé","Petit oiseau rouge ; cane.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Sens et espèce à confirmer."),
(11,"Caneton","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(12,"Oie","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(13,"Oison","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(14,"Dindon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(15,"Dinde","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(16,"Perdrix","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(17,"Caille","jaxanŋoña","Gajaaga / Bakel","Caille.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","",""),
(18,"Tourterelle","boore","non précisé","Tourterelle, pigeon.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","jaajinboore; janjinboore; madixanxurusi; xuduxudu; Boorinxulle","jaajinboore = tourterelle domestique ; madixanxurusi = tourterelle (validé référent) ; Boorinxulle = tourterelle (régional)."),
(19,"Pigeon sauvage","","","","","NON RÉSOLU","","Pas de forme spécifique ; boore = tourterelle/pigeon générique."),
(20,"Pigeon domestique","baxubaxu","non précisé","Pigeon.","Dictionnaire soninké.docx","CANDIDAT À VÉRIFIER","boore; makkaboore; Boore","makkaboore = pigeon variété (validé référent) ; biri = pigeon de Guinée ; Boore = pigeon (régional)."),
(21,"Faisan","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(22,"Francolin","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(23,"Outarde","jaxaŋooñe","Gajaaga / Bakel","Outarde.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","",""),
(24,"Autruche","firige","non précisé","Autruche.","Dictionnaire soninké.docx; Source lexicale régionale · RES-0238","CANDIDAT À VÉRIFIER","",""),
(25,"Coucou","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(26,"Huppe fasciée","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(27,"Calao","Kanjanbare","Gajaaga / Bakel","Calao.","Glossaire communautaire — à vérifier · RES-0251","DÉJÀ PRÉSENT DANS LE CORPUS","kuume","kanjanbare = Calao à bec rouge (validé référent_linguistique) ; kuume = calao d'Abyssinie."),
(28,"Guêpier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(29,"Rollier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(30,"Martin-pêcheur","karadige","Gajaaga / Bakel","Vautour, épervier, martin pêcheur (polysémie).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","janba","Polysémie forte — sens spécifique « martin pêcheur » à confirmer ; janba = même polysémie (verbe/nom)."),
(31,"Aigle","gope","Gajaaga / Bakel","Aigle.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","goppe; kolice; luuxo","goppe = rapace/faucon (régional) ; kolice = aigle à tête blanche ; luuxo = aigle variété (validé référent)."),
(32,"Aigle pêcheur","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(33,"Faucon","goppe","non précisé","Rapace, faucon.","Source lexicale régionale — à vérifier · RES-0239","CANDIDAT À VÉRIFIER","","gope = aigle (sens proche, distinct à ne pas fondre sans validation)."),
(34,"Épervier","karadige","Gajaaga / Bakel","Vautour, épervier, martin pêcheur (polysémie).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","janba","Polysémie forte — sens spécifique « épervier » à confirmer."),
(35,"Buse","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(36,"Vautour","karadige","Gajaaga / Bakel","Vautour.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","janba","janba = polysémie vautour/épervier/martin pêcheur ; Karadige = vautour (régional)."),
(37,"Vautour charognard","","","","","NON RÉSOLU","","Pas de forme spécifique ; karadige = vautour générique."),
(38,"Milan","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(39,"Balbuzard pêcheur","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(40,"Chouette","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(41,"Hibou","gurugute","Gajaaga / Bakel","Hibou.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","suxunñanjaare; gurugutte","suxunñanjaare = hibou (externe) ; gurugutte = hibou (régional)."),
(42,"Effraie","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(43,"Busard","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(44,"Faucon crécerelle","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(45,"Autre rapace nocturne","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(46,"Héron","jitooregume","Gajaaga / Bakel","Héron.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","jenjerinxulle; waaliwaali","jenjerinxulle = aigrette/pique-bœuf ; waaliwaali = aigrette/pique-bœuf (externe)."),
(47,"Grande aigrette","jenjerinxulle","Gajaaga / Bakel","Aigrette, pique-bœuf (héron garde-bœuf).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","waaliwaali; Saaxo","Saaxo = aigrette (régional)."),
(48,"Petite aigrette","","","","","NON RÉSOLU","","Pas de forme spécifique ; jenjerinxulle = aigrette générique."),
(49,"Cigogne","jinme","Gajaaga / Bakel","Cigogne.","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","suxunjanme; jin-xulle","suxunjanme = cigogne (externe) ; jin-xulle = cigogne (référent, lot L57-L70)."),
(50,"Grue","xumaare","non précisé","Grue couronnée, paon.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","kamara; kumare",""),
(51,"Flamant rose","saaxulle","non précisé","Flamant.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(52,"Pélican","Dibongué","historique (Sénégal, non précisé)","Pélican.","Faidherbe, Langues sénégalaises, 1887, p. 141 (domaine public)","CANDIDAT À VÉRIFIER","","Attestation historique ; OCR à vérifier, confidence basse ; normalisation proposée : dibonge."),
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
(92,"Chanter","suge","Gajaaga / Bakel","Chanter.","Liste référent","CANDIDAT À VÉRIFIER","suugu","suugu = chanter (externe). jakki = flatter/chanter des louanges (sens distinct)."),
(93,"Pépier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(94,"Croasser","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(95,"Crier (cri d'oiseau)","xaru","Gajaaga / Bakel","Crier, pousser un cri (sens générique).","Liste référent","CANDIDAT À VÉRIFIER","gangi; geeje; gangu","Sens générique « crier » ; cri d'oiseau spécifique à confirmer."),
(96,"Picorer","sopi","non précisé","Hacher, trancher, picorer, piquer (serpent) (polysémie).","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Polysémie forte — sens « picorer » d'oiseau à confirmer."),
(97,"Couver","xeefu","non précisé","Couver les œufs.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","",""),
(98,"Éclore","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(99,"Migrer","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(100,"Se percher","","","","","NON RÉSOLU","","Pas de forme trouvée."),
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
    print(f"=== LOT 3 (oiseaux) : generation des livrables ===")
    print(f"Dossier de sortie : {OUT}")
    print(f"Mode : {'VERIFICATION (sans ecriture)' if check else 'ECRITURE'}")
    if check:
        prefix = "lot03_oiseaux"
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
