# Audit de statut des rapprochements — famille, salutations et religion (27 décembre 2026)

## Portée

Ce contrôle complète le suivi des 15 formes du lot du 18 décembre. Il compare les candidats avec les entrées effectivement présentes dans le lexique central de `main`.

**Aucune forme candidate n'est promue, aucune variante n'est créée et aucun sens n'est fusionné.** Le contrôle porte sur l'existence des rapprochements et sur le statut actuel des entrées déjà présentes.

## Rapprochements familiaux

| Candidat | Entrée centrale rapprochée | Sens central | Statut central | Conclusion |
|---|---|---|---|---|
| `faaba-tugunne` | `faabatugunne` — SNK-LEX-1867 | frère cadet du père | `candidat_dictionnaire_a_verifier` | Concordance de sens, mais ni la segmentation ni la validation du candidat ne sont acquises. |
| `faaba-xoore` | `faabaxoore` — SNK-LEX-1868 | frère aîné du père | `candidat_dictionnaire_a_verifier` | Même prudence ; conserver le contraste cadet/aîné. |

Ces deux rapprochements ne sont donc pas des correspondances avec des entrées déjà validées par le référent : les entrées centrales elles-mêmes restent des candidates de dictionnaire à vérifier.

## Salutations

| Candidat | Entrée centrale rapprochée | Sens central | Statut central | Conclusion |
|---|---|---|---|---|
| `mba` | `nba` — SNK-LEX-3869 | réponse à une salutation (homme) | `source_externe_a_verifier` | Sens proche ; l'alternance m-/n- et le caractère abrégé ne sont pas arbitrés. |

`maharaba` reste une candidate indépendante. Aucune variante n'est ajoutée à `nba`.

## Religion et rites

| Candidat | Entrée centrale rapprochée | Sens central | Statut central | Conclusion |
|---|---|---|---|---|
| `sallifana` | `salle` — SNK-LEX-4243 | prière ; fête, cérémonie | `source_externe_a_verifier` | Domaine commun, mais pas de sens « prière de midi » démontré. |
| `sallifana` | `laxasara` — SNK-LEX-3401 | prière de seize heures, deuxième prière | `source_externe_a_verifier` | Horaire différent ; ne pas assimiler. |
| `sallifana` | `ɲaagaye` — SNK-LEX-3936 | prière | `source_externe_a_verifier` | Sens générique seulement. |
| `saxufo`, `suxufo` | `soxufo` — SNK-LEX-4517 | couchette, lit ; prière faite avant de se coucher la nuit | `source_externe_a_verifier` | Rapprochement plausible ; formes candidates à garder distinctes jusqu'à arbitrage. |
| `faajiri` | `fajiri` — SNK-LEX-1910 | aube | `candidat_dictionnaire_a_verifier` | Proximité temporelle, mais forme et sens rituel non confirmés. |
| `faajiri` | `lafajiri` — SNK-LEX-3349 | aube, aurore ; prière du matin | `source_externe_a_verifier` | Correspondance de domaine ; source encore à vérifier. |
| `sun-xaso` | `sunxaso` — SNK-LEX-4560 | mois de Ramadan | `source_externe_a_verifier` | Trait d'union à arbitrer ; ne pas normaliser automatiquement. |
| `annabi` | `annabinyinme` — SNK-LEX-5512 | prophète | `source_externe_a_verifier` | Relation de sens possible, autonomie de la forme non établie. |
| `annabi` | `faare` — SNK-LEX-1884 | messager, envoyé, prophète ; message | `candidat_dictionnaire_a_verifier` | Champ sémantique voisin, pas preuve d'identité lexicale. |
| `junuubu` | `junubu` — SNK-LEX-2905 | péché ; conséquence punitive d'un péché | `valide_par_referent_linguistique` | Le sens est déjà attesté pour `junubu`, mais la longueur vocalique de `junuubu` ne l'est pas. |
| `junuubu` | `junubungolle` — SNK-LEX-2906 | péché | `valide_par_referent_linguistique` | Relation morphologique/lexicale à documenter ; ne change pas la graphie de `junubu`. |
| `debere` | `booli` — SNK-LEX-0558 | idole | `candidat_dictionnaire_a_verifier` | Recouvrement sémantique ; pas d'équivalence établie. |
| `debere` | `boori` — SNK-LEX-0561 | fétiche | `candidat_dictionnaire_a_verifier` | Recouvrement sémantique ; pas d'équivalence établie. |
| `debere` | `korote` — SNK-LEX-3232 | fétiche, sortilège, mauvais sort | `valide_par_referent_linguistique` | Sens voisin, mais `debere` reste une forme distincte non validée. |

Les propositions `aljanna`, `almaami`, `amiina` et les rapprochements de `annabi` avec d'autres formes du lot restent à documenter. Aucun rapprochement lexical direct ne justifie leur intégration à une entrée active à ce stade.

## Validations distinctes déjà acquises

Les formes suivantes gardent leur validation propre, sans la transférer aux candidats voisins :

- Famille / relations : `baaye`, `taata`, `tugume`, `aliyatiime`, `aaxi`, `yaxi`, `bucce`, `buccene`.
- Accueil : `baasu`.
- Religion : `baraaje`, `jaabe`, `hadama`, `haawa`.
- `junubu` et `junubungolle` gardent leur statut validé propre ; cela ne valide pas automatiquement `junuubu`.
- `korote` garde son statut validé propre ; cela ne valide pas automatiquement `debere`.

`xarallenme` reste classé dans la catégorie source « famille » du lot L57-L70, mais sa glose « apprenti, élève » relève de l'apprentissage et non de la parenté.

## Modifications et garde-fous

- Aucun changement au lexique central.
- Aucun changement de statut, de graphie, de variante ou de sens.
- Aucun audio ni index RAG modifié.
- Les 15 propositions du lot du 18 décembre restent en statut `a_verifier`.
- Le test automatisé du lot 18 vérifie désormais également les statuts des entrées centrales rapprochées afin d'empêcher qu'une prochaine modification ne transforme silencieusement une piste en validation.
