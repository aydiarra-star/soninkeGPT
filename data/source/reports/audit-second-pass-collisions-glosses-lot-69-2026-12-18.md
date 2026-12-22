# Second pass — recoupements de gloses et formes composées du lot de 69 candidats

Date : 2026-12-18  
Périmètre : PR #88, registre `data/candidates/lot-referent-2026-12-18.csv` comparé au lexique actif `data/source/lexique-soninke-fr-base.csv`.

## Méthode et limites

- Lecture CSV avec respect des champs cités : 69 candidats et 5 570 fiches du lexique actif.
- Comparaison exacte des graphies candidates aux champs `soninke` et `variantes`, après normalisation Unicode NFC et casse uniquement.
- Contrôle séparé des gloses françaises identiques et des occurrences d'une forme candidate à l'intérieur d'un composé.
- Une glose française identique indique une piste de rapprochement sémantique, pas une équivalence linguistique ni une variante.
- Une occurrence dans un composé n'atteste pas la forme isolée.
- Aucun statut candidat n'a été changé ; aucune entrée du lexique actif n'a été modifiée.

## Résultat des correspondances graphiques exactes

Aucune des 69 graphies candidates n'est une forme principale exacte du lexique actif. Une seule apparaît exactement dans un champ de variantes :

- `denba` (LOT18-SNK-033) apparaît dans les variantes de `Yera`, SNK-LEX-5471, dont la glose est « troisième garçon ». Ce rattachement ne valide pas « tisserand (oiseau) ». Conserver l'hypothèse d'un homonyme et ne pas fusionner.

## Recoupements de gloses à examiner

Les fiches ci-dessous ont une glose française identique ou un segment de glose identique. Ce sont des repères pour la revue, pas des propositions de fusion.

| Candidat | Glose du candidat | Fiches existantes à relire |
|---|---|---|
| LOT18-SNK-004 `faajiri` | prière de l’aube ; aube | SNK-LEX-0492 `biijibaajo`, SNK-LEX-1910 `fajiri`, SNK-LEX-3017 `kanka`, SNK-LEX-4552 `sunke`, SNK-LEX-5497 `yillankara` — « aube » |
| LOT18-SNK-011 `junuubu` | péché | SNK-LEX-2905 `junubu`, SNK-LEX-2906 `junubungolle`, SNK-LEX-5165 `xatawu` |
| LOT18-SNK-012 `soomon-fate` | lèvre | SNK-LEX-0283 `gnougnou`, SNK-LEX-0284 `some` |
| LOT18-SNK-013 `gegeeme` | mâchoire | SNK-LEX-2998 `kanbangolle` |
| LOT18-SNK-016 `kittindoron-yugo` | pouce | SNK-LEX-1726 `doronbaraxate`, SNK-LEX-1737 `doronxoore`, SNK-LEX-1738 `doronyugo` |
| LOT18-SNK-018 `nuxun-yintu` | moustache | SNK-LEX-2765 `jeemene` — fiche polysémique (« matelas en paille / moustache ») |
| LOT18-SNK-019 `sellinñelle` | cheville | SNK-LEX-1418 `taxaane`, SNK-LEX-4456 `solladiɲiime` |
| LOT18-SNK-022 `saayeli` | nord | SNK-LEX-4176 `saaheli` |
| LOT18-SNK-023 `banboxu` | sud | SNK-LEX-0225 `banboxo`, SNK-LEX-1358 `banbuxu`, SNK-LEX-1946 `fankitte` |
| LOT18-SNK-025 `muusuune` | chat | SNK-LEX-3799 `muusine` |
| LOT18-SNK-031 `sagalamme` | porc-épic | SNK-LEX-4224 `sagalanme` — différence de consonne finale à vérifier |
| LOT18-SNK-036 `bappoore` | capitaine (poisson) | SNK-LEX-1360 `bapoore` — différence de gémination à vérifier |
| LOT18-SNK-039 `tineeni` | lundi | SNK-LEX-4726 `tenenŋe` |
| LOT18-SNK-040 `arijuma` | vendredi | SNK-LEX-0686 `alijuma`, SNK-LEX-2896 `juma` (fiche à plusieurs sens) |
| LOT18-SNK-041 `soxuba` | matin | SNK-LEX-0872 `suxuba` |
| LOT18-SNK-044 `nagije` | rosée | SNK-LEX-3895 `nigije` — différence vocalique à vérifier |
| LOT18-SNK-047 `ŋuñi` | ouvrir | SNK-LEX-4076 `ŋuɲi`, SNK-LEX-0172 `wunyi`, SNK-LEX-1452 `bugandi`, SNK-LEX-1469 `bugundi`, SNK-LEX-5039 `wuɲi` — comparer notamment ñ/ɲ, sans les neutraliser |
| LOT18-SNK-049 `tebulle` | nuage | SNK-LEX-0895 `kaba`, SNK-LEX-0896 `tabulle` — forme proche à examiner ; ne pas écarter l'homonymie signalée |
| LOT18-SNK-050 `xemecu` | ciseaux | SNK-LEX-5195 `xemece` |
| LOT18-SNK-052 `haccitaare` | petit déjeuner | SNK-LEX-2129 `soxubanfo`, SNK-LEX-2537 `hacitaade` |
| LOT18-SNK-053 `taafiya` | éventail | SNK-LEX-4626 `tafiya` |
| LOT18-SNK-054 `gondome` | pilon | SNK-LEX-2419 `gondanme` |
| LOT18-SNK-055 `debere` | fétiche ; idole | SNK-LEX-0558 `booli`, SNK-LEX-0561 `boori` |
| LOT18-SNK-058 `guube` | dévier ; tourner ; virer | SNK-LEX-0146 `filinka`, SNK-LEX-0791 `quuse`, SNK-LEX-4770 `tiirinbe`, SNK-LEX-4789 `tirinba` — recoupement partiel sur « tourner » |
| LOT18-SNK-063 `tansolle` | jambe | SNK-LEX-1414 `tanxare` — à distinguer de « tibia » |
| LOT18-SNK-064 `segenxotte` | colonne vertébrale | SNK-LEX-4589 `suxuɲanxotte` |
| LOT18-SNK-065 `minnaano` | moustache | SNK-LEX-2765 `jeemene` — fiche polysémique (« matelas en paille / moustache ») |

## Formes candidates apparaissant seulement à l'intérieur d'autres entrées

Ces occurrences peuvent aider à retrouver des exemples, mais ne prouvent pas l'existence autonome du candidat :

- `annabi` dans `annabinyaqexoxone` (SNK-LEX-5328), `annabinyaqe` (SNK-LEX-5441) et `annabinyinme` (SNK-LEX-5512) ; les composés sont liés au calendrier lunaire et au prophète.
- `soxuba` dans `soxubanfo` (SNK-LEX-2129), `soxubanlaqe` (SNK-LEX-3813) et `soxubanyige` (SNK-LEX-3814).
- `lelle` dans `fanqalelle` (SNK-LEX-1954) et `lelleri` (SNK-LEX-3426), sans preuve du sens « après-midi ».
- `jaaranda` dans `jaarandaana` (SNK-LEX-2637), « médecin, docteur, guérisseur » ; la forme courte n'est pas une variante enregistrée.
- `dangini` dans `xemparadangini` (SNK-LEX-1304), dans une forme verbale dérivée.
- `xodoone` dans `tanbaxodoone` (SNK-LEX-4649), « escargot ».
- `mange` dans `mangesi` (SNK-LEX-3580), « magasin » ; aucune équivalence avec le statut social proposé.
- `taalibe` dans `moodintaalibe` (SNK-LEX-3709), dans une entrée composée.
- `mba` comme séquence interne dans `sumba`, `diamba`, `mbaari` et `diamba-nde` ; ces occurrences ne valident pas la réponse de salutation.

## Décisions de conservation

1. Maintenir les 69 lignes en `a_verifier`.
2. Ne pas convertir les ressemblances de graphie en variantes automatiquement : en particulier `sagalamme/sagalanme`, `ŋuñi/ŋuɲi`, `nagije/nigije`, `xemecu/xemece`, `taafiya/tafiya` et `gondome/gondanme`.
3. Demander des exemples prononcés et contextualisés pour les formes ambiguës, notamment les locutions de main, les termes religieux, les réponses de salutation et les formes de temps.
4. Ne pas modifier le lexique actif, les règles grammaticales ou les fichiers audio sur la base de ce seul rapprochement.

Conclusion : ce second passage enrichit l'index d'arbitrage et révèle plusieurs rapprochements supplémentaires à examiner. Il ne valide aucune nouvelle traduction.
