#!/usr/bin/env python3
# Generation des livrables LOT 2 : insectes, arachnides et autres petites créatures - 100 notions.
# Fichiers de travail uniquement ; aucun fichier de corpus n'est modifie.
import csv, os
from collections import Counter

ROOT = "/home/user/soninkeGPT"
OUT = ROOT

STATUSES = {"ATTESTÉ DOCUMENTAIREMENT","CANDIDAT À VÉRIFIER","VARIANTE RÉGIONALE","À CONFIRMER AU GAJAAGA","NON RÉSOLU","DÉJÀ PRÉSENT DANS LE CORPUS"}

# (n, francais, soninke, region, definition, source, statut, variantes_csv, note_non_resolu)
ROWS = [
(1,"Moustique","moxaane","non précisé","Moustique, petite mouche piquante.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","ATTESTÉ DOCUMENTAIREMENT","muxumuxaane",""),
(2,"Mouche","siyanŋe","non précisé","Mouche.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","Suwaane; Siyane; siyánŋè","Formes régionales (RES-0286/0287/0288) dans le corpus — à vérifier."),
(3,"Mouche domestique","","","","","NON RÉSOLU","","Pas de forme spécifique ; siyanŋe = mouche générique (non « domestique »)."),
(4,"Mouche bleue","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(5,"Moucheron","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(6,"Abeille","tulle","non précisé","Abeille.","Lot lexical T–W validé par le référent linguistique 2026-12-22; Source lexicale · RES-0300","ATTESTÉ DOCUMENTAIREMENT","neene",""),
(7,"Abeille sauvage","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(8,"Guêpe","jaame","non précisé","Guêpe, frelon.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","bununbuna; bunanbuna",""),
(9,"Frelon","jaame","non précisé","Guêpe, frelon.","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","",""),
(10,"Bourdon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(11,"Papillon","Moodillenme","non précisé","Papillon.","Source lexicale — à vérifier · RES-0278","CANDIDAT À VÉRIFIER","","Forme régionale à vérifier."),
(12,"Chenille","xuude","non précisé","Ver, chenille.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","bandanŋe; Xuude",""),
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
(34,"Pou","duune","Gajaaga / Bakel","Pou (insecte parasite).","CNRS lexique des noms","ATTESTÉ DOCUMENTAIREMENT","duuñe; dúuñè",""),
(35,"Morpion","fette","non précisé","Insecte parasite, morpion.","Dictionnaire soninké.docx (Google Doc d–f)","CANDIDAT À VÉRIFIER","",""),
(36,"Coléoptère","","","","","NON RÉSOLU","","Pas de forme générique (scarabée = coléoptère mais pas le terme général)."),
(37,"Scarabée","kanmenlenme","non précisé","Variété de scarabée (litt. « enfant de la pluie »).","Dictionnaire soninké (Google Doc) g–k","ATTESTÉ DOCUMENTAIREMENT","",""),
(38,"Bousier","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(39,"Charançon","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(40,"Coccinelle","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(41,"Araignée","Sanbamiraana","Gajaaga / Bakel","Araignée.","Source lexicale — à vérifier · RES-0280","DÉJÀ PRÉSENT DANS LE CORPUS","sanbameraana; Sambamirané","Sambamirané : attestation historique Faidherbe 1887 (domaine public, OCR à vérifier)."),
(42,"Grande araignée","Sanbamiraana","Gajaaga / Bakel","Araignée (forme générique ; distinction « grande » non documentée).","Source lexicale — à vérifier · RES-0280","À CONFIRMER AU GAJAAGA","","Distinction morphologique non attestée ; confirmer localement."),
(43,"Araignée sauteuse","Sanbamiraana","Gajaaga / Bakel","Araignée (forme générique ; « sauteuse » non documentée).","Source lexicale — à vérifier · RES-0280","À CONFIRMER AU GAJAAGA","","Distinction non attestée ; confirmer localement."),
(44,"Araignée venimeuse","Sanbamiraana","Gajaaga / Bakel","Araignée (forme générique ; « venimeuse » non documentée).","Source lexicale — à vérifier · RES-0280","À CONFIRMER AU GAJAAGA","","Distinction non attestée ; confirmer localement."),
(45,"Toile d'araignée","sanbameranjala","non précisé","Toile d'araignée.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","meranjala",""),
(46,"Scorpion","ñanto","Gajaaga / Bakel","Scorpion.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","ATTESTÉ DOCUMENTAIREMENT","Ñanto",""),
(47,"Scorpion noir","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(48,"Scorpion jaune","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(49,"Tique","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(50,"Acarien","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(51,"Ver de terre","dugunoxo","non précisé","Ver de terre (appât pour pêche).","Validation directe du référent 2026-12-27 · RES-0736","ATTESTÉ DOCUMENTAIREMENT","Ñiini-miselle","dugunoxo : sens précis « appât » ; distinguer de xude = ver générique."),
(52,"Ver intestinal","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(53,"Ver parasite","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(54,"Sangsue","ñece","non précisé","Sangsue (polysémie : brisure de mil / sangsue).","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","","Polysémie forte — sens « sangsue » à confirmer."),
(55,"Mille-pattes","ñantonsi","Gajaaga / Bakel","Scolopendre, mille-pattes venimeux à morsure douloureuse.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","ATTESTÉ DOCUMENTAIREMENT","tuŋuñiñe; Tugunuuñe",""),
(56,"Cent-pattes","","","","","NON RÉSOLU","","Pas de forme spécifique (distinct de mille-pattes)."),
(57,"Iule","tuŋuñiñe","non précisé","Iule, mille-pattes.","Dictionnaire soninké SIL/IPS L–Y","CANDIDAT À VÉRIFIER","tuñuuña",""),
(58,"Larve d'insecte","quudo","non précisé","Ver, larve.","CNRS lexique des noms","CANDIDAT À VÉRIFIER","",""),
(59,"Asticot","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(60,"Chenille processionnaire","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(61,"Escargot","Tanbaxodoone","Gajaaga / Bakel","Escargot.","Lot lexical T–W validé par le référent linguistique 2026-12-22; Source lexicale · RES-0302","ATTESTÉ DOCUMENTAIREMENT","tanbaxodoone",""),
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
(93,"Ramper","neenu","non précisé","Ramper.","Dictionnaire soninké SIL/IPS L–Y; validation référent — lot 27","ATTESTÉ DOCUMENTAIREMENT","xiiri",""),
(94,"Voler (pour un insecte)","kanpindi","non précisé","Voler (glosse « oiseau » ; usage insecte à confirmer).","Dictionnaire soninké (Google Doc) g–k","CANDIDAT À VÉRIFIER","kanpi","kanpi = voler (dans l'air), validé référent mais glosse oiseau."),
(95,"Bourdonner","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(96,"Fourmiller","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(97,"Essaimer","","","","","NON RÉSOLU","","Pas de forme trouvée."),
(98,"Tisser une toile","sonundi","Gajaaga / Bakel","Tisser, entrecroiser des fils.","Liste référent; Dictionnaire soninké g–k","ATTESTÉ DOCUMENTAIREMENT","geesimiri; miri",""),
(99,"Se transformer en adulte","","","","","NON RÉSOLU","","Pas de forme spécifique."),
(100,"Infestation d'insectes","","","","","NON RÉSOLU","","Pas de forme trouvée."),
]

def wcsv(path, header, rows):
    if "/data/" in path or path.startswith("data/"):
        raise SystemExit(f"Garde-fou : refus d'ecrire dans le lexique officiel (data/) : {path}")
    with open(path, "w", newline="", encoding="utf-8-sig") as f:
        wr = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL)
        wr.writerow(header)
        wr.writerows(rows)

# 1. Tableau principal
wcsv(os.path.join(OUT,"lot02_insectes_100.csv"),
     ["N°","Français","Soninke","Région","Définition","Source","Statut"],
     [[n,fr,sn,reg,d,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS])

# 2. Variantes
var_rows = [[n,fr,sn,var,src,st] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if var and var.strip()]
wcsv(os.path.join(OUT,"lot02_insectes_variantes.csv"),
     ["N°","Français","Soninke principal","Variantes / formes alternatives","Source","Statut"], var_rows)

# 3. Non résolus
nr_rows = [[n,fr,note] for (n,fr,sn,reg,d,src,st,var,note) in ROWS if st=="NON RÉSOLU"]
wcsv(os.path.join(OUT,"lot02_insectes_non_resolus.csv"),
     ["N°","Français","Note / piste d'élicitation"], nr_rows)

# Comptes
c = Counter(st for (_,_,_,_,_,_,st,_,_) in ROWS)
attested = c["ATTESTÉ DOCUMENTAIREMENT"]
present = c["DÉJÀ PRÉSENT DANS LE CORPUS"]
candidats = c["CANDIDAT À VÉRIFIER"]
variantes = c["VARIANTE RÉGIONALE"]
conf_gajaaga = c["À CONFIRMER AU GAJAAGA"]
nonresolu = c["NON RÉSOLU"]
new_candidats = candidats + conf_gajaaga
doc_formes = attested + present
print("=== RAPPORT COMPTES ===")
print(f"Notions examinees : {len(ROWS)}")
print(f"Correspondances existantes (DÉJÀ PRÉSENT DANS LE CORPUS) : {present}")
print(f"ATTESTÉ DOCUMENTAIREMENT : {attested}")
print(f"CANDIDAT À VÉRIFIER : {candidats}")
print(f"À CONFIRMER AU GAJAAGA : {conf_gajaaga}")
print(f"VARIANTE RÉGIONALE : {variantes}")
print(f"NON RÉSOLU : {nonresolu}")
print(f"Nouveaux candidats (CANDIDAT + À CONFIRMER) : {new_candidats}")
print(f"Formes documentees (ATTESTÉ + DÉJÀ PRÉSENT) : {doc_formes}")
print(f"Formes localement confirmees (ATTESTÉ) : {attested}")
