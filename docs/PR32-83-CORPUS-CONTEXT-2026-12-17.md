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

Le corpus contient de nombreux exemples de `ni ya` et de `n'ti`, mais la séquence seule ne suffit pas à valider l'analyse grammaticale proposée dans la candidate. La littérature comparative décrit, pour le soninké, une copule nominale positive `ni` et négative `heti`, ainsi qu'une copule adverbiale positive `wa` et négative `nta` (Creissels, Mandenkan 68). Cette description doit rester une comparaison typologique, et non une règle importée automatiquement dans la variété du projet.

Point décisif retrouvé dans les notes de recherche du corpus : elles rapportent une **confirmation du locuteur du projet** selon laquelle `yi` = « est » et `ti` = « n'est pas », employés comme auxiliaires de la conjugaison et suivis d'une forme verbale en `-ni`. Elles donnent notamment `n'ti ri-ni daga` comme décomposition du futur négatif. La candidate `n'ti` ne doit donc pas être réduite à une négation locative : elle est cohérente avec l'auxiliaire négatif confirmé dans les notes du projet. Les occurrences `anké n'ti dagana` et `ikou n'ti rini` du corpus sont compatibles avec cette analyse.

La candidate `ni ya` mérite un autre contrôle : les notes du projet rapportent aussi `ni` comme auxiliaire dans une construction d'inaccompli passé (`nke ni tere-ne`), tandis que la littérature décrit `ni` comme copule nominale dans une variété étudiée. La séquence `ni ya` ne doit pas être enregistrée comme une copule indivisible avant d'avoir vérifié si `ni` et `ya` ont des fonctions distinctes dans chaque contexte.

### 2. `siri` / `sìrì` : tons non notés, sens à arbitrer

La candidate `sìrì` est glosée « devoir (verbe statif) », alors que plusieurs phrases du corpus écrivent `siri` sans diacritiques tonals et le traduisent dans des contextes de quantité/intensité/durée (« ne mange pas trop », « nous avons parlé longtemps »). **On ne peut pas conclure à une contradiction sémantique** : les notes du projet précisent que les tons ne sont pas écrits dans l'orthographe courante. Les formes `siri` et `sìrì` peuvent donc être homographes à l'écrit courant, mais distinctes tonalement, ou relever d'une polysémie. Conserver les deux analyses et demander des exemples oraux avec tons/contexte avant de trancher.

### 3. `qawa` / `qáwà`

Les deux candidates sont rapprochées après neutralisation tonale, et le corpus ne fournit qu'une phrase écrite `qawa`, dans un contexte traduit par « nous devons acheter plusieurs choses ». Comme les tons ne sont pas notés dans l'orthographe courante du projet, cette occurrence ne permet pas de choisir entre `qawa` et `qáwà`, ni de confirmer leur catégorie grammaticale respective. Il s'agit d'une seule attestation orthographique non tonalisée, pas de deux validations indépendantes. Garder les deux traces séparées jusqu'à arbitrage.

### 4. `xenxe` et `qenqe`

La forme `xenxe` apparaît sous cette graphie dans le corpus, dans des phrases traduites par « dormir ». Le lexique contient déjà `qenqe` avec le même sens. Creissels décrit pour le parler du Kingi une analyse de `q` et `x` comme allophones d'un même phonème, mais cette observation est dialectale et ne doit pas être appliquée automatiquement à toutes les variétés. Garder `xenxe` comme forme attestée dans le corpus et `qenqe` comme entrée lexicale existante ; faire confirmer leur relation pour la variété du projet.

### 5. Rapprochements de formes lexicales

Le corpus contient les formes candidates `xumbene`, `fene`, `filli` et `siki`, tandis que le lexique actuel contient respectivement des formes proches `kumbene`, `fane`, `fillo` et `sikko` avec des gloses proches ou identiques. Ce sont des candidats sérieux à validation de variantes, pas des doublons certains. La candidate `doke` n'a pas d'occurrence dans les 781 phrases, mais le lexique contient `dooke` « là-bas » : le rapprochement doit être confirmé sans importer `doke` automatiquement.

Pour `xenxe` / `qenqe`, Creissels décrit `q` et `x` comme réalisations d'un même phonème dans le parler du Kingi. Il indique également que les réalisations et systèmes phonologiques varient selon les parlers, et note que les systèmes prosodiques de l'ouest peuvent différer. Cette source rend le rapprochement plausible pour certaines variétés, mais ne prouve pas l'équivalence dans la variété du projet, dont les notes indiquent une orthographe en `x` confirmée par le locuteur.

### 6. Formes grammaticales et constructions

Les formes courtes `me`, `ra`, `ni`, `du`, `ado`, `n'ga`, `n'gana`, ainsi que les constructions `ni a ni`, `sere su`, `dinan-ti`, doivent être évaluées dans leur phrase complète. Le décompte de tokens ne sépare pas toujours homonymie, particule, morphème lié, variation d'orthographe ou segmentation. En particulier, `ra` est observé dans `nké ra nti watia` (« Je ne peux pas maintenant ») : l'exemple ne permet pas de valider isolément le sens de `ra` sans analyser la séquence entière.

## Sources de référence consultées

- Creissels, Denis. 2016. *Phonologie segmentale et tonale du soninké (parler du Kingi)*, Mandenkan 55, notamment introduction (variété du Kingi et diversité ouest/est) et section 2.2.4 (réalisation de q/x). https://llacan.cnrs.fr/PDF/Mandenkan55/55creissels.pdf
- Notes de recherche du projet `snk_engine`, sections « Être, avoir, la négation » et « CONFIRMÉ : yi / ti est l'auxiliaire de toute la conjugaison ». https://oscarmedra.github.io/snk_engine/projet/recherche/
- Creissels, Denis. *Unity and diversity in grammaticalization scenarios* (discussion des copules et marqueurs prédicatifs soninké). https://www.academia.edu/84424960/Unity_and_diversity_in_grammaticalization_scenarios
- Creissels, Denis. *Verbal and non-verbal predication in Mande languages*, Mandenkan 68, section 3. https://llacan.cnrs.fr/PDF/Mandenkan68/68_1creissels.pdf
- Corpus de comparaison : `snk_engine/corpus/valide/`, attribution conservée dans chaque ligne du JSONL, licence CC BY 4.0.

## Conclusion

Ne pas importer les candidates en bloc. Prioriser pour validation orale les rapprochements lexicaux avec occurrence corpus, et séparer les fonctions grammaticales des lemmes. Les points à arbitrer (`siri/sìrì`, `qawa/qáwà`, les analyses de `ni ya` et `n'ti`, ainsi que le rapprochement inter-dialectal `xenxe/qenqe`) restent bloqués pour toute fusion automatique.

Le détail complet des 83 lignes, des occurrences et des exemples est dans `data/candidates/pr32-83-corpus-context-2026-12-17.csv`.
