# LOT 2 — Insectes, arachnides et autres petites créatures — 100 notions
## Rapport d'extraction, de recherche et d'audit (document de travail)

**Date :** 2026-12-29
**Branche :** `research/fauna-lots-01-02-03` (depuis `main` `1bbcfbf`)
**Statut :** document de base pour audit linguistique humain — **non prêt pour intégration** dans SoninkeGPT

---

## 1. Objectif

Produire un inventaire lexical de 100 notions françaises relatives aux insectes, arachnides, myriapodes,
mollusques et autres petites créatures, avec pour chaque notion une forme soninké (ou l'absence de forme),
une région, une définition, une source et un statut de fiabilité. **Aucun fichier de corpus officiel n'a été modifié.**

## 2. Méthodologie

1. **Extraction automatique** via `research/lexicon/fauna/lot02_extract.py` (lecture seule, 0 modification de corpus) :
   - lexique de base `data/source/lexique-soninke-fr-base.csv` ;
   - registre faune candidats `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv` ;
   - registre d'attestations de référents `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv`.
   - Match par mots entiers (`word_boundary_match`) pour les mots courts, sous-chaine pour les locutions.
   - Résultat de l'extraction : **129 hits dans le lexique de base, 36 dans le registre faune, 0 dans le registre d'attestations**.
2. **Revue manuelle** de chaque notion : filtrage des faux positifs (notamment les termes de culture, de vêtements,
   de bois, d'être humain qui apparaissent par mot-clé mais ne désignent pas un insecte) ; distinction des sens ;
   repérage des homonymes (ex. `xuude` = ver/chenille vs. `dugunoxo` = ver de terre ; `bosi/sugi` = sucer vs. insecte suceur).
3. **Attribution d'un statut** parmi les six valeurs autorisées, en distinguant attestation documentaire,
   candidat à vérifier, variété régionale, à confirmer au Gajaaga, non résolu, déjà présent dans le corpus.

3. **Normalisation orthographique (audit 2) :** les formes utilisant **ɲ** ont été converties en **ñ** (phonème palatal nasal identique, norme sénégalaise privilégiée) ; **ŋ** (eng) est conservé. Les homonymes et distinctions de sens sont préservés, aucune variante n'a été fusionnée.

4. **Refonte des scripts (audit 3) :** les six scripts sont devenus **reproductibles et sûrs** :
   - suppression des chemins absolus ; chemins relatifs calculés depuis le fichier Python (`research/lexicon/fauna/`) ;
   - les `build.py` écrivent **uniquement** dans `research/lexicon/fauna/` (livrables), avec garde-fou refusant toute écriture dans `data/`, les audios ou les autres dossiers du projet ;
   - **aucun écrasement** d'un fichier existant sans autorisation explicite (`--force`) ; mode de **vérification sans écriture** (`--check`) sur les builds ;
   - **suppression des variantes strictement redondantes** (formes identiques à la forme principale, indépendantes de la casse) — les variantes régionales/tonales distinctes sont conservées, aucun homonyme fusionné ;
   - sortie CSV en LF, byte-identique à la regénération ;
   - les **accents préexistants** sur les formes (`senè`, `bènne`, `siyánŋè`) sont **conservés** — ce sont des graphies documentées, non des marques tonales introduites par l'audit.

5. **Audit des validations linguistiques (audit 4) :** les entrées portant la mention **« validation référent — lot 27 »** ont été réexaminées.
   - La mention « lot 27 » correspond à une **validation du référent datée 2026-12-27**, enregistrée dans `data/source/lexique-soninke-fr-base.csv` avec le statut `source_externe_a_verifier;valide_par_referent` (ou `candidat_dictionnaire_a_verifier;valide_par_referent`).
   - **Distinction validation audio / linguistique :** le statut `valide_par_referent` (sans suffixe `_linguistique`) ne constitue **pas** une validation linguistique explicite — il peut recouvrir une validation audio. Seul le statut `valide_par_referent_linguistique` atteste une validation linguistique précise.
   - **Aucune source documentaire précise** (dictionnaire ou lexique citant explicitement la forme avec attestation ferme) ne justifiait le statut **ATTESTÉ DOCUMENTAIREMENT** pour ces entrées. Elles ont été **rétrogradées en CANDIDAT À VÉRIFIER** (LOT 1 : N°39 sinfare, N°44 muusine, N°49 makkaboore, N°83 nagaana, N°86 nagaani ; LOT 2 : N°1 moxaane, N°46 ñanto, N°55 ñantonsi, N°93 neenu ; LOT 3 : N°66 legano, N°77 kanpe, N°91 kanpi).
   - **Accents préexistants** (`senè`, `bènne`, `siyánŋè`, etc.) : provenance vérifiée (Halaoui 2002 ; CNRS transcription tonale ; Taine-Cheikh source régionale). **Conservés en l'état**, ni supprimés ni modifiés arbitrairement — ils sont des graphies documentées, non des marques tonales introduites par l'audit.

6. **Réexamen des ATTESTÉ DOCUMENTAIREMENT (audit 5) :** chaque entrée encore classée ATTESTÉ DOCUMENTAIREMENT a été auditée.
   - **Distinction stricte** : attestation documentaire externe (dictionnaire, CNRS, Girier, Faidherbe) ≠ validation linguistique du référent ≠ validation audio ≠ présence dans le lexique.
   - **5 entrées rétrogradées en CANDIDAT À VÉRIFIER** car leur source était uniquement **validation référent / liste référent** (pas d'attestation documentaire externe) : LOT 1 N°85 xamu ; LOT 2 N°6 tulle, N°51 dugunoxo, N°61 Tanbaxodoone ; LOT 3 N°92 suge.
   - **28 ATTESTÉ conservés** : tous justifiés par une **source documentaire réelle** (Dictionnaire soninké SIL/IPS ou Google Doc g–k, CNRS lexique, Girier lexique, Faidherbe 1887). Le détail des preuves est dans `ATTESTATIONS-EXAMEN.md`.
## 3. Statuts autorisés (contrôle fermé)

- `ATTESTÉ DOCUMENTAIREMENT`
- `CANDIDAT À VÉRIFIER`
- `VARIANTE RÉGIONALE`
- `À CONFIRMER AU GAJAAGA`
- `NON RÉSOLU`
- `DÉJÀ PRÉSENT DANS LE CORPUS`

## 4. Comptes de l'audit final

| Indicateur | Valeur |
|---|---|
| Nombre de notions examinées | **100** |
| Correspondances existantes (DÉJÀ PRÉSENT DANS LE CORPUS) | **5** |
| Formes attestées (ATTESTÉ DOCUMENTAIREMENT) | **5** |
| Nouvelles formes candidates (CANDIDAT À VÉRIFIER) | **30** |
| Formes à confirmer au Gajaaga (À CONFIRMER AU GAJAAGA) | **3** |
| Variantes régionales (VARIANTE RÉGIONALE) | **0** |
| Formes localement confirmées (ATTESTÉ DOCUMENTAIREMENT) | **5** |
| Formes documentées au total (ATTESTÉ + DÉJÀ PRÉSENT) | **10** |
| Notions non résolues (NON RÉSOLU) | **57** |

Les 100 notions sont continues (1→100), sans doublon artificiel. Les quatre fichiers sont mutuellement cohérents.

**Note sur VARIANTE RÉGIONALE = 0 :** aucune forme identifiée dans ce lot ne porte une provenance régionale
(Mali/Mauritanie/Gambie) clairement distincte du Gajaaga/Bakel. Les formes « non précisé » sont marquées
comme telles et ne sont pas présentées comme Gajaaga sans preuve.

## 5. Distribution par bloc de notions

- **A. Insectes volants (1–20) :** `moxaane` (moustique, candidat), `siyanŋe` (mouche, candidat), `tulle` (abeille,
  attestée), `jaame` (guêpe/frelon, attestée), `buure` (criquet/sauterelle, candidat), `deebune` (fourmi volante, candidat).
  Vacants : mouche domestique, mouche bleue, moucheron, abeille sauvage, bourdon, libellule, demoiselle, cigale,
  locuste, termite ailé.
- **B. Insectes rampants (21–40) :** `Boroxonille` (fourmi, corpus), `denŋeñe` (fourmi rouge, candidat),
  `xingiñe` (fourmi magnan, candidat), `xaase` (termite, candidat), `Suturan-fuune` (cafard, corpus),
  `Xiñinxiña` (punaise de lit, corpus), `duune` (pou, attestée), `fette` (morpion, candidat),
  `kanmenlenme` (scarabée, attestée), `danme` (puce, candidat).
  Vacants : blatte, grillon, criquet terrestre, perce-oreille, coléoptère, bousier, charançon, coccinelle.
- **C. Arachnides (41–50) :** `Sanbamiraana` (araignée, corpus ; historique Faidherbe), `sanbameranjala` (toile d'araignée,
  candidat), `ñanto` (scorpion, candidat). Vacants : scorpion noir/jaune, tique, acarien.
- **D. Vers et myriapodes (51–60) :** `dugunoxo` (ver de terre, attestée), `ñantonsi` (mille-pattes, candidat),
  `tuŋuñiñe` (iule, candidat), `quudo` (larve, candidat). Vacants : ver intestinal, ver parasite, cent-pattes,
  asticot, chenille processionnaire.
- **E. Mollusques et aquatiques (61–70) :** `Tanbaxodoone` (escargot, attestée), `xaafura` (moule/coquille, candidat).
  Vacants : limacine, coquille d'escargot, œuf d'escargot, palourde, petite crevette, larve de moustique, têtard, petit crustacé.
- **F. Insectes nuisibles (71–80) :** **tous NON RÉSOLU** — les hits sont des faux positifs (cultures, mil, vêtements,
  bois, être humain) ou des verbes (sucer), pas des noms d'insectes nuisibles.
- **G. Morphologie (81–90) :** `kanpe` (aile, candidat — glosse oiseau), `ta` (patte, corpus), `yelle` (œuf, candidat).
  Vacants : antenne, aiguillon, dard, mandibule, carapace, chrysalide, mue d'insecte.
- **H. Comportements (91–100) :** `bunu` (piquer, candidat), `xiñi` (mordre, candidat), `neenu` (ramper, candidat),
  `kanpindi` (voler, candidat — glosse oiseau), `sonundi` (tisser, attestée).
  Vacants : bourdonner, fourmiller, essaimer, se transformer en adulte, infestation.

## 6. Sources utilisées

1. **Lexique de base** — `data/source/lexique-soninke-fr-base.csv` (Girier — lexique, RES-0278…0302 ; Dictionnaire soninké SIL/IPS ;
   Dictionnaire soninké.docx / Google Doc ; CNRS transcription tonale ; validations de référents — lot 27 ; Faidherbe 1887).
2. **Registre faune candidats** — `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv`.
3. **Registre d'attestations de référents** — `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv` (0 hit utile).
4. **Faidherbe (1887)** — *Langues sénégalaises* (archive.org, domaine public). Attestation historique : `Sambamirané` = araignée (p. 79).
   Confidence élevée, OCR à vérifier.

## 7. Sources exclues

- Sources sous **CC BY 4.0**, conformément à la politique documentée (EXTERNAL-LEXICON-SOURCES.md).
- Dictionnaires génériques web sans provenance vérifiable pour la forme soninké — non retenus comme attestations.
- Toutes les sources dont la provenance/parler ne pouvait être identifié ont été exclues ou marquées `non précisé`
  sans être présentées comme Gajaaga.

## 8. Fiches de variantes et non résolus

- **`lot02_insectes_variantes.csv`** — 22 lignes : formes alternatives/orthographiques (ex. `Suwaane/Siyane/siyánŋè` pour mouche ;
  `bununbuna/bunanbuna` pour guêpe ; `tuŋuñiñe/Tugunuuñe` pour mille-pattes). **Non fusionnées** — à valider séparément.
- **`lot02_insectes_non_resolus.csv`** — 57 lignes : notions sans forme, avec piste d'élicitation et, le cas échéant,
  mention des faux positifs écartés.

## 9. Recommandations pour l'audit

1. **Faux positifs documentés** : plusieurs notions (insecte du mil, insecte des vêtements, insecte du bois,
   insecte parasite de l'être humain) n'ont retourné que des termes hors-sens. Ils sont marqués NON RÉSOLU avec
   la raison explicite — ne pas les résoudre par déduction.
2. **Formes génériques vs. notions spécifiques :** `siyanŋe` = mouche (non « domestique »/« bleue ») ; `jaame` = guêpe/frelon ;
   `buure` = criquet/sauterelle (non « terrestre » ni « locuste »). Les distinctions spécifiques restent à éliciter.
3. **Glosses zoologiques à étendre :** `kanpe` (aile), `kanpindi` (voler) sont attestés mais leur glosse mentionne l'oiseau ;
   usage insecte à confirmer → CANDIDAT À VÉRIFIER.
4. **Homonymies préservées :** `xuude` (ver/chenille) vs. `dugunoxo` (ver de terre) ; `bosi/sugi` (sucer, verbe) vs.
   « insecte suceur de sang » (pas de nom) ; `sufa` (piquer scorpion) vs. `bunu` (piquer insecte/épine).
5. **Ce document n'est pas prêt pour la production.** Toute intégration doit passer par un contrôle linguistique humain
   (sens exact, catégorie grammaticale, homonymes, variants orthographiques, distinction espèce/stade) avant toute fusion.

## 10. Fichiers créés (tous dans `research/lexicon/fauna/`)

| Fichier | Contenu |
|---|---|
| `lot02_insectes_100.csv` | Tableau principal : 100 notions, colonnes N°/Français/Soninke/Région/Définition/Source/Statut |
| `lot02_insectes_rapport.md` | Ce rapport d'audit |
| `lot02_insectes_variantes.csv` | Variantes/formes alternatives (22 lignes) |
| `lot02_insectes_non_resolus.csv` | Notions non résolues + pistes d'élicitation (57 lignes) |
| `research/lexicon/fauna/lot02_extract.py` | Script d'extraction (lecture seule, réutilisable) |
| `research/lexicon/fauna/lot02_build.py` | Script de génération des CSV (lecture seule, réutilisable) |

**Aucun fichier de corpus officiel (`data/`) n'a été modifié, fusionné ou supprimé.**
