# Contre-vérification des 37 formes candidates — vocabulaire snk_engine

Date : 17 décembre 2026  
Périmètre : `data/candidates/snk-engine-lexical-review-2026-12-17.csv`, lexique SoninkeGPT (`data/source/lexique-soninke-fr-base.csv`, 5 570 entrées) et registre d'homonymes (`data/source/lexique-homonymes-valides-2026-10-25.csv`, 380 lignes).

## Résultat principal

La page de vocabulaire de `snk_engine` annonce 1 790 formes, dont 428 appuyées par au moins deux sources indépendantes. Elle distingue explicitement les formes du locuteur du projet, le SIL 2016, le guide d'écriture 2020 et le glossaire. Le projet précise que les parlers diffèrent selon les régions et que seules les formes du locuteur entrent dans son moteur de conjugaison.

Cette source est une **contre-vérification indépendante**, pas une validation automatique de la variété de référence de SoninkeGPT. Les rapprochements ci-dessous servent à mieux classer les candidats et à éviter les doublons. Ils ne changent pas le lexique actif. Une égalité après suppression des accents ne suffit pas à établir une identité de sens : le cas `téh/teh` est documenté séparément comme conflit.

## A. Correspondances fortes dans le vocabulaire publié

| Candidate du corpus | Forme trouvée dans snk_engine | Indication publiée | Source / ligne |
|---|---|---|---|
| `dimma` | `dimma` | moment | locuteur, L494 |
| `dji` | `ji · dji` | eau | locuteur, SIL 2016, glossaire, L205 |
| `yeli` | `yeli` | viens ! | locuteur, glossaire, L1868 |
| `kamu` | `kamu` | ciel | locuteur, L794 |
| `kawu` | `kawu · kaawu` | oncle / oncle maternel | locuteur, SIL 2016, L99 |
| `Ma-ma` | `ma-ma` | grand-mère | locuteur, L1286 |
| `mina` | `mina · minna` | où | locuteur, L1326 |
| `muma` | `muma` | tout, entier | locuteur, L1330 |
| `niani` | `ni a ni / niani` | construction existentielle « il y a » | locuteur, L1368 |
| `yéréxaté` | `yerexate` | repas | locuteur, L1873 ; différence d'accentuation |
| `yokuni` | `yoku-ni` | choses | locuteur, L1897 ; différence de segmentation graphique |

**Décision :** conserver les graphies du corpus et les correspondances comme références de revue. Les formes `niani` et `yeli` doivent notamment être analysées dans leur fonction grammaticale/constructionnelle avant d'être comptées comme nouveaux lemmes.

## B. Correspondances proches : variantes ou formes apparentées à vérifier

| Candidate | Forme proche publiée | Indication publiée | Pourquoi ne pas fusionner automatiquement |
|---|---|---|---|
| `guné` | `gunne · gune` | brousse ; champ | Correspondance graphique proche et contexte « champ » concordant ; accentuation/forme exacte à arbitrer. L201 |
| `yité` | `yitte · yite` | arbre | Le contexte « sous un arbre / beaucoup d'arbres » concorde ; la forme exacte et l'accentuation doivent être confirmées. L233 |
| `guiri` | `Giri` | se lever | Le contexte de réveil concorde, mais la graphie comporte un `u` supplémentaire. L668 |
| `diomou` | `diomu` | bien, en bonne santé | Les deux traductions de contexte concernent une personne qui va bien ; différence de graphie `ou/u`. L503 |
| `yigane` | `Yiga`, `yigaye`, `Yige` | manger ; fait de manger ; prendre un repas | Les contextes décrivent une action de manger. La forme candidate peut être une flexion ou une dérivation, pas un lemme nouveau. L1876-L1879 |
| `yigué` | `Yige`, `yigaye` | manger ; fait de manger | Parenté sémantique probable, mais la forme n'est pas identique. L1878-L1879 |
| `lamané` | `lemane` | un peu | Les contextes évoquent une petite maison ; différence vocalique `a/e`. L1255 |
| `lémané` | `lemane` | un peu | Graphie très proche après normalisation des accents ; les contextes « quelques minutes » et « mange peu » concordent. L1255 |
| `lomunu` | `leminu` | deux/trois enfants ; enfants | Les contextes concernent les enfants, mais la différence vocalique est notable. L1256-L1264 |
| `kiyi` | `kiyi nsiga`, `kiyi mbaka` | midi ; est | Les deux occurrences du candidat appartiennent à ces expressions ; ne pas créer un lemme autonome `kiyi`. L1188-L1189 |

## C. Formes à traiter d'abord comme segmentation, grammaire ou expressions

| Candidate | Contexte observé | Décision provisoire |
|---|---|---|
| `adi` | apparaît dans des séquences telles que `a di ...` | Vérifier la segmentation en mots et le rôle de `a` et `di`. |
| `odi` | apparaît aussi sous la forme séparée `o di ...` dans le même corpus | Ne pas indexer comme lemme avant analyse morphologique. |
| `okou` | pronom dans des phrases traduites par « nous » | Comparer au pronom local `oku` (registre grammatical `SNK-GRM-0004`) ; vérifier la graphie avec le référent. |
| `ikou` | pronom dans des phrases traduites par « ils/elles » | Comparer au pronom local `iku` (`SNK-GRM-0006`) ; vérifier la graphie avec le référent. |
| `kou` | apparaît dans plusieurs constructions après des groupes nominaux/pronominaux | Fonction non établie ; examiner la segmentation et la syntaxe. |
| `gui` | apparaît dans des phrases interrogatives et des séquences d'arrivée | Fonction non établie ; ne pas proposer de glose isolée. |
| `riya` | `n rini riya` / `ake l'rini riya`, traduits au futur | Candidat de marqueur temporel ou de construction verbale ; pas un lemme nominal/verbal établi. |
| `daŋa-ni` | apparaît dans deux phrases différentes, dont une construction d'intention/achat | Examiner la segmentation et la morphologie ; ne pas supprimer le suffixe apparent. |
| `gaaga-na` | apparaît dans des séquences de narration après paiement/achat | Possibilité de connecteur ou forme composée ; fonction à établir. |

## D. Candidats sans correspondance suffisamment probante dans cette page

| Candidate | Contextes du corpus | Action |
|---|---|---|
| `locolou` | aller à l'école / revenir de l'école | Aucun équivalent suffisamment probant dans la liste publiée ; examiner comme emprunt ou terme régional. |
| `baka` | avant le lever du soleil | Pas de correspondance probante ; garder les deux contextes. |
| `sangana` | enfants qui jouent | Pas de correspondance probante ; catégorie verbale possible, non validée. |
| `sorékompé` | dans la cuisine | Pas de correspondance exacte ; examiner comme composé ou expression. |
| `wetiéti` | monnaie rendue par le vendeur | Pas de correspondance probante ; terme à forte valeur pratique, à soumettre au référent. |
| `xobono` | contexte de famille / achats pour la famille | Pas de correspondance probante ; vérifier la forme et les variantes. |

## E. Conflits et protections contre les faux doublons dans SoninkeGPT

1. **`téh` ≠ `teh` sans arbitrage.** La forme du corpus est traduite « thé » dans ses deux contextes, tandis que la page de vocabulaire publie `teh` « huile » (locuteur, L1611). L'identité graphique après normalisation des accents masque donc un conflit sémantique possible : homonymie, variante régionale ou traduction source à vérifier. Garder deux sens séparés jusqu'à validation.\n2. **`Ma-ma` ≠ fusion automatique avec `mama`.** Le lexique SoninkeGPT contient `mama` (`SNK-LEX-3567`) avec le sens « faire mal, choquer », source SIL/IPS à vérifier. La source `snk_engine` donne `ma-ma` « grand-mère » (locuteur). Il s'agit d'un possible homonyme ou d'une différence de segmentation ; préserver les deux dossiers.
3. **`kawu` / `kaawu`.** SoninkeGPT possède déjà `kaawu` (`SNK-LEX-2950`), validé par le référent. La source externe donne `kawu · kaawu`. Ne pas créer un doublon ; soumettre l'alias `kawu` au contrôle de graphie.
4. **`dji` / `ji`.** SoninkeGPT possède `ji` (`SNK-LEX-0765`), encore marqué source externe à vérifier. La source externe associe explicitement `ji` et `dji` à « eau ». Prioriser l'arbitrage de cette variante plutôt que créer une entrée indépendante.
5. **`dimma` / `dinma`.** SoninkeGPT possède `dinma` (`SNK-LEX-1671`) au statut de candidat dictionnaire à vérifier. La page externe distingue `dimma` (locuteur) et `Dinma` (glossaire). Ne pas fusionner sans arbitrage régional/phonologique.
6. **`yokuni` / `yokkuni`.** SoninkeGPT possède `yokkuni` (`SNK-LEX-5530`) avec une glose différente (« parties sexuelles », terme poli), tandis que la source externe donne `yoku-ni` « choses ». Ne surtout pas fusionner sur la seule proximité orthographique ; vérifier homonymie et graphie.
7. **`mina` / `minna`.** Le registre d'homonymes contient déjà `minna` (`SNK-HOM-LY-2026-0039), validé comme pronom interrogatif « où ? ». La source externe associe `mina · minna`. Examiner comme variante potentielle, pas comme nouveau sens.
8. **`yigane` / `yige`.** SoninkeGPT a déjà `yige`, `yigene` et `yigaye` avec des statuts validés. La candidate semble relever de la morphologie du verbe « manger » ; garder dans la file grammaticale.

## Décisions d'intégration

- Aucune nouvelle entrée n'est promue dans le lexique actif par ce contre-audit.
- Les correspondances fortes deviennent des **pistes de rapprochement** avec source, ligne et statut conservés.
- Les conflits de sens et de graphie restent séparés jusqu'à validation du référent de SoninkeGPT.
- Les formes grammaticales et expressions multi-mots restent hors du lexique des lemmes.
- Les 37 lignes originales restent intactes dans le CSV source ; ce rapport ne remplace ni les données brutes ni les décisions du référent.

## Source et attribution

noah-medra (ORCID 0009-0003-6018-9802), *snk_engine — Soninké : structure de la langue, moteur de conjugaison et corpus parallèle*, page « Le vocabulaire », 2026, CC BY 4.0 : https://oscarmedra.github.io/snk_engine/langue/vocabulaire/ et dépôt https://github.com/oscarmedra/snk_engine.

La page indique 1 790 mots, 428 attestés par au moins deux sources indépendantes, et détaille les limites régionales des sources SIL 2016, guide 2020 et glossaire. Conserver cette attribution si des extraits de la page ou de ses données sont réutilisés.

## Fichier d'audit exploitable

Le rapprochement des 37 formes est aussi conservé en CSV dans `data/candidates/snk-engine-lexical-crosscheck-2026-12-17.csv`. Ce fichier reprend sans les altérer les 15 colonnes du CSV source et ajoute le statut d'audit, la correspondance éventuelle dans `snk_engine`, la ligne de source, les rapprochements locaux SoninkeGPT et une décision provisoire. Comptage : 11 correspondances fortes, 10 rapprochements proches, 9 dossiers de grammaire/segmentation, 6 sans correspondance probante et 1 conflit sémantique (`téh`/`teh`).
