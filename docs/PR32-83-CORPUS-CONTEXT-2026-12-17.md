# Audit contextuel des 83 candidates de la PR #32 dans le corpus CC BY 4.0

Date : 2026-12-17

## Périmètre

Les 83 candidates du fichier `data/candidates/nouvelles-entrees-grammaticales-2026-10-24.csv` ont été recherchées dans les 781 phrases du corpus `snk_engine` importé dans cette PR. La comparaison porte sur des séquences de tokens contiguës, pas sur des sous-chaînes arbitraires. Deux mesures sont conservées :
- **forme exacte** : casse neutralisée, mais diacritiques conservés ;
- **forme normalisée** : accents/tons neutralisés pour repérer les rapprochements, en conservant `ñ` distinct de `n`.

Résultats :
- 33/83 candidates ont au moins une occurrence exacte dans le corpus ;
- 13/83 ont une occurrence uniquement après neutralisation des diacritiques ;
- 37/83 n'ont aucune séquence de tokens correspondante dans ce corpus.

Une occurrence dans une phrase ne prouve pas à elle seule le sens, la catégorie grammaticale, le statut de lemme, ni l'appartenance à la variété de référence. Les exemples sont des données de corpus sous CC BY 4.0, et les candidats historiques gardent leurs propres sources et statuts.

## Points linguistiques à ne pas confondre

### 1. `ni`, `ni ya`, `n'ti` : distinguer les fonctions

Le corpus contient de nombreux exemples de `ni ya` et de `n'ti`, mais la séquence seule ne suffit pas à valider l'analyse grammaticale proposée dans la candidate. La littérature comparative décrit, pour le soninké du Kingi, une copule nominale positive `ni` et négative `heti`, ainsi qu'une copule adverbiale positive `wa` et négative `nta` (Creissels, Mandenkan 68). Il faut donc éviter de généraliser la candidate locale `ni ya` ou de rabattre `n'ti` sur une simple négation locative sans validation dialectale.

Le corpus contient aussi `n'ti` dans des phrases traduites au futur négatif, par exemple `anké n'ti dagana` (« Tu ne partiras pas ») et `ikou n'ti rini) (« Ils ne viendront pas »). La description candidate « négatif de yi en contexte locatif » est donc trop étroite pour couvrir les emplois attestés dans le corpus ; l'analyse exacte du marqueur doit être réexaminée.

### 2. `siri` / `sìrì` : conflit sémantique important

La candidate `sìrì` est glosée « devoir (verbe statif) », alors que les phrases du corpus où apparaît la forme non accentuée `siri` la traduisent dans des contextes de quantité/intensité/durée : « ne mange pas trop », « la récolte sera bonne » et « nous avons parlé longtemps ». Les occurrences du corpus sont uniquement rapprochées après normalisation tonale pour `sìrì`. Ce n'est pas une validation du sens « devoir » : conserver deux analyses possibles et demander un arbitrage au locuteur.

### 3. `qawa` / `qáwà`

Les deux candidates sont rapprochées après neutralisation tonale, mais le corpus n'apporte qu'une phrase avec la graphie non accentuée `qawa`, traduite dans un contexte de nécessité (« nous devons acheter plusieurs choses »). Ce n'est pas deux attestations indépendantes et cela ne permet pas de confirmer le contour tonal ni la catégorie stative. Garder les deux traces séparées jusqu'à arbitrage.

### 4. `xenxe` et `qenqe`

La forme `xenxe` apparaît sous cette graphie dans le corpus, dans des phrases traduites par « dormir ». Le lexique contient déjà `qenqe` avec le même sens. Creissels décrit pour le parler du Kingi une analyse de `q` et `x` comme allophones d'un même phonème, mais cette observation est dialectale et ne doit pas être appliquée automatiquement à toutes les variétés. Garder `xenxe` comme forme attestée dans le corpus et `qenqe` comme entrée lexicale existante ; faire confirmer leur relation pour la variété du projet.

### 5. Rapprochements de formes lexicales

Le corpus contient les formes candidates `xumbene`, `fene`, `filli` et `siki`, tandis que le lexique actuel contient respectivement des formes proches `kumbene`, `fane`, `fillo` et `sikko` avec des gloses proches ou identiques. Ce sont des candidats sérieux à validation de variantes, pas des doublons certains. La candidate `doke` n'a pas d'occurrence dans les 781 phrases, mais le lexique contient `dooke) « là-bas » : le rapprochement doit être confirmé sans importer `doke) automatiquement.

### 6. Formes grammaticales et constructions

Les formes courtes `me`, `ra`, `ni), `du), `ado), `n'ga), `n'gana), ainsi que les constructions `ni a ni`, `sere su), `dinan-ti`, doivent être évaluées dans leur phrase complète. Le décompte de tokens ne sépare pas toujours homonymie, particule, morphème lié, variation d'orthographe ou segmentation. En particulier, `ra) est observé dans `nké ra nti watia) (« Je ne peux pas maintenant ») : l'exemple ne permet pas de valider isolément le sens de `ra) sans analyser la séquence entière.

## Sources de référence consultées

- Creissels, Denis. 2016. *Phonologie segmentale et tonale du soninké (parler du Kingi)*, Mandenkan 55. https://llacan.cnrs.fr/PDF/Mandenkan55/55creissels.pdf
- Creissels, Denis. *Unity and diversity in grammaticalization scenarios* (discussion des copules et marqueurs prédicatifs soninké). https://www.academia.edu/84424960/Unity_and_diversity_in_grammaticalization_scenarios
- Creissels, Denis. *Verbal and non-verbal predication in Mande languages*, Mandenkan 68, section 3. https://llacan.cnrs.fr/PDF/Mandenkan68/68_1creissels.pdf
- Corpus de comparaison : `snk_engine/corpus/valide/`, attribution conservée dans chaque ligne du JSONL, licence CC BY 4.0.

## Conclusion

Ne pas importer les candidates en bloc. Prioriser pour validation orale les rapprochements lexicaux avec occurrence corpus, et séparer les fonctions grammaticales des lemmes. Les conflits `siri/sìrì`, `qawa/qáwà`, les analyses de `ni ya) et `n'ti), ainsi que les rapprochements inter-dialectaux `xenxe/qenqe), restent bloqués pour toute fusion automatique.

Le détail complet des 83 lignes, des occurrences et des exemples est dans `data/candidates/pr32-83-corpus-context-2026-12-17.csv`.
