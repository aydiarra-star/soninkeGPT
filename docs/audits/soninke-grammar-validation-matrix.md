# Matrice de validation linguistique Soninké — moteur et grammaire

**Statut :** audit documentaire, non normatif  
**Date :** 2026-12-18  
**Périmètre :** `app.js`, `data/grammaire/soninke.yaml`, `tests/voice.test.cjs` sur `main`  
**Règle de sécurité linguistique :** ce document décrit les divergences et les tests à effectuer. Il ne transforme pas une sortie actuelle du moteur en vérité grammaticale et ne propose aucune forme Soninké non attestée.

## 1. Objectif et méthode

Construire un oracle de validation indépendant du code. Pour chaque construction, conserver séparément :

1. la phrase française de déclenchement ;
2. le pronom français et sa forme Soninké courte/longue ;
3. la sortie actuelle de `composeSoninkeTranslation` ;
4. la règle YAML correspondante ;
5. un exemple Soninké complet exact, avec sa provenance ;
6. la validation du référent (personne, variété, date) ;
7. le verdict.

Verdicts autorisés :

- **ATTESTE** : exemple complet confirmé par le référent pour la variété retenue, ou corpus explicitement validé comme référence.
- **DIVERGENT** : une source de référence validée contredit la sortie ou la règle implémentée.
- **À CONFIRMER** : données contradictoires, exemple incomplet, statut de source insuffisant ou absence d'arbitrage.
- **NON GÉRÉ** : construction documentée dans le YAML mais sans chemin dédié dans le parseur/compositeur.
- **NON TESTÉ** : cas pas encore exécuté. Ce statut ne signifie ni correct ni incorrect.

Ne jamais conclure **ATTESTE** à partir du seul fait qu'un test automatisé passe : un test peut simplement figer le comportement existant.

## 2. Inventaire des pronoms et risque de conflit

Le moteur JS définit six personnes, chacune avec une forme courte et une forme longue. Le YAML déclare les mêmes six personnes en deux séries.

| Personne | Français | Forme | Série YAML | Particule selon règle générale YAML |
|---|---|---:|---|---|
| 1sg | je | `n` | diminutif | non |
| 1sg | je | `nke` | longue | non |
| 2sg | tu | `an` | diminutif | non |
| 2sg | tu | `anke` | longue | oui |
| 3sg | il / elle / on | `a` | diminutif | non |
| 3sg | il / elle / on | `ake` | longue | oui |
| 1pl | nous | `o` | diminutif | non |
| 1pl | nous | `oku` | longue | non |
| 2pl | vous | `xa` | diminutif | non |
| 2pl | vous | `xaku` | longue | oui |
| 3pl | ils / elles | `i` | diminutif | non — conflit à arbitrer |
| 3pl | ils / elles | `iku` | longue | oui |

### Conflit particulier : `i`

Le YAML et `SONINKE_PRONOUNS` associent `i` à 3pl. Le dépôt contient aussi une validation explicite datée du 25-10-2026 qui associe `I` à 2pl (« vous »), et `Iku` à 3pl. La même forme normalisée `i` est donc revendiquée pour deux personnes.

**Traçage technique effectué sur `main` :**
- `data/source/lexique-soninke-fr-base.csv`, ligne 195 : `i` = « ils / elles », série brève 3pl ; statut source `fourni_par_referent`, mais `definition_statut=redigee_a_valider`.
- `data/source/pronoms-personnels-valides-2026-10-25.csv`, ligne 6 : `I` = « vous », avec statut `valide_par_referent_linguistique`. Le chargeur `loadAllData` met à jour l'entrée existante en comparant les clés avec `normalizeLexicalKey`, qui met la casse en minuscules : `I` et `i` deviennent donc la même clé.
- `data/source/manifest-577-review.csv`, ligne 178 : l'enregistrement `snk-00177` porte le texte `i`, une source de grammaire externe et un statut de prononciation `validee_100_par_referent`. Ce statut valide l'audio/la prononciation, pas l'attribution de la glose « vous » ou « ils / elles ».
- `data/voice-memory.json`, entrée audio `i` : glose enregistrée « ils / elles ». Dans `loadAllData`, l'audio du manifeste est indexé avant la mémoire audio ; sa glose française est prise dans l'entrée lexicale déjà écrasée par la validation `I` = « vous ». L'entrée mémoire `i` est ensuite ignorée car la clé existe déjà.
- `tests/voice.test.cjs`, lignes 70–82 : le test vérifie l'entrée lexicale `I` = « vous » et `findAudioInfo('i').francais === 'vous'`. Cette dernière assertion observe donc une glose héritée du lexique fusionné, et non une validation sémantique indépendante de l'audio.

Le fichier d'échantillons contient par ailleurs plusieurs phrases SIL/IPS où `i` est aligné sur « ils/elles » (par exemple les identifiants `sil-ips-l-y-0004`, `-0005`, `-0098`, `-0123`). Ces paires ont une licence de redistribution à vérifier et ne doivent pas être confondues avec une validation directe du référent pour le pronom isolé.

Ce traçage renforce le constat de collision, mais ne permet pas de décider si la forme doit être distinguée par la variété, la série pronominale, la prosodie ou une autre propriété. Ne pas arbitrer par la casse : la normalisation actuelle l'efface.

**Mesure conservatoire :** ne pas produire de nouvelle phrase 3pl à partir de la seule composition grammaticale tant que le référent n'a pas arbitré la valeur de `i`. Les phrases complètes exactes déjà retrouvées dans le corpus gardent leur priorité. La protection correspondante est portée par la PR #81 ; vérifier sa présence dans `main` avant toute affirmation sur le comportement déployé.

## 3. Matrice personne × construction

Les douze formes sont suivies séparément. La colonne « particule YAML » reflète seulement la liste générale `particules.personnes`. Les colonnes JS décrivent le code observé et non la grammaire correcte.

| Personne | Forme | Particule générale YAML | Passé intransitif JS | Passé transitif JS | Futur / lointain JS | Verdict linguistique |
|---|---|---|---|---|---|---|
| 1sg | `n` | non | aucune particule | particule appliquée au verbe | marqueur sans particule | À CONFIRMER |
| 1sg | `nke` | non | aucune particule | particule appliquée au verbe | marqueur sans particule | À CONFIRMER |
| 2sg | `an` | non | particule appliquée | `n'di` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 2sg | `anke` | oui | particule appliquée | `n'di` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 3sg | `a` | non | particule appliquée | `da` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 3sg | `ake` | oui | particule appliquée | `da` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 1pl | `o` | non | particule appliquée | `da` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 1pl | `oku` | non | particule appliquée | `da` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 2pl | `xa` | non | particule appliquée | `n'di` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 2pl | `xaku` | oui | particule appliquée | `n'di` puis particule au verbe | marqueur sans particule | À CONFIRMER |
| 3pl | `i` | non — conflit | particule appliquée | `da` puis particule au verbe | marqueur sans particule | À CONFIRMER — conflit pronominal |
| 3pl | `iku` | oui | particule appliquée | `da` puis particule au verbe | marqueur sans particule | À CONFIRMER |

**Lecture technique :** le compositeur applique `combineNasalParticle(verbBare)` sans filtrage de personne dans le passé transitif. Dans le passé intransitif, il l'applique à toute personne sauf 1sg (les deux formes 1sg partagent le même attribut `person`). Pour les futurs, il ajoute `yi rini` ou `rini` sans particule au marqueur. Ces constats décrivent le code, pas la grammaire correcte.

## 4. Matrice des constructions

| Construction YAML | Forme/marqueur indiqué par YAML | Chemin JS identifié | Verdict audit |
|---|---|---|---|
| Passé intransitif | marqueur nul, particule selon règle | `past`, branche intransitive | DIVERGENCE de placement/personnes à arbitrer |
| Passé avec objet | `di` + objet + particule sur verbe ; `da` est documenté comme variante de `di` | branche transitif choisit `n'di` pour 1sg/2sg/1pl/2pl, sinon `da`, puis nasalise aussi le verbe | DIVERGENCE de placement/personnes à arbitrer : le code ne reproduit pas simplement la règle générale YAML |
| Passé avec objet `da` | `da` + objet + particule sur verbe ; YAML indique que `da` et `di` s'emploient l'un pour l'autre | branche transitif choisit `da` hors 1sg/2sg/1pl/2pl et nasalise le verbe | À CONFIRMER : distribution du marqueur et particule du verbe à vérifier personne par personne |
| Futur proche | `yi rini`, particule sur marqueur | `future` ajoute `yi rini` brut | DIVERGENT |
| Futur lointain | `rini`, particule sur marqueur | `futureFar` ajoute `rini` brut | DIVERGENT |
| Imminent | `fayi rini`, particule | aucune branche dédiée identifiée | NON GÉRÉ |
| Progressif avec `watia` | `fayi` + forme progressive + `watia` | aucune branche dédiée identifiée | NON GÉRÉ |
| Demande | `na` | aucune branche dédiée identifiée | NON GÉRÉ |
| Demande avec objet | `na` + objet + particule verbe | aucune branche dédiée identifiée | NON GÉRÉ |
| Inaccompli `wa` | `wa`, variantes `yi/fayi` documentées | `imperfective` générique `wa` + forme progressive | À CONFIRMER : variantes non représentées |
| Inaccompli `do` et variantes | marqueurs dédiés YAML | aucune branche dédiée identifiée | NON GÉRÉ |

## 5. Négations : divergences à résoudre

| Cas | YAML | Moteur JS | Conclusion |
|---|---|---|---|
| Passé négatif | `maxa` | `ma` (commenté comme ayant `maxa` en variante) | À CONFIRMER : forme de référence et distribution |
| Futur proche négatif | `n'ti rini` + radical | `n'ti rini` + forme inaccomplie si disponible | DIVERGENT par rapport à l'exemple YAML `anke n'ti rini daga` |
| Variante future négative | `n'taxa rini` + radical | aucune règle dédiée identifiée | NON GÉRÉ |
| Futur lointain négatif | pas de clé dédiée claire dans le compositeur | le parseur peut classer `futureFar`, puis le compositeur redirige la négation vers `futureNearNeg` | NON GÉRÉ comme catégorie distincte |
| Inaccompli négatif | règle moteur `nta` + forme inaccomplie | `imperfectiveNeg` | À CONFIRMER par exemples référents |

## 6. Banc de collecte des exemples validés

Aucune sortie attendue n'est préremplie dans ce tableau. Chaque ligne doit être complétée avec un exemple complet et sa provenance avant d'ajouter une assertion de résultat.

| ID | Personne | Construction | Transitif ? | Initiale du marqueur/verbe | Phrase française de test | Exemple Soninké exact | Source / référence | Validation référent | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| V-001 | 1sg | passé intransitif | non | — | à définir | à collecter | — | — | NON TESTÉ |
| V-002 | 2sg | passé intransitif | non | — | à définir | à collecter | — | — | NON TESTÉ |
| V-003 | 3sg | passé intransitif | non | — | à définir | à collecter | — | — | NON TESTÉ |
| V-004 | 1pl | passé intransitif | non | — | à définir | à collecter | — | — | NON TESTÉ |
| V-005 | 2pl | passé intransitif | non | — | à définir | à collecter | — | — | NON TESTÉ |
| V-006 | 3pl | passé intransitif | non | — | à définir | à collecter | — | — | NON TESTÉ |
| V-007 | 1sg | passé transitif | oui | — | à définir | à collecter | — | — | NON TESTÉ |
| V-008 | 2sg | passé transitif | oui | — | à définir | à collecter | — | — | NON TESTÉ |
| V-009 | 3sg | passé transitif | oui | — | à définir | à collecter | — | — | NON TESTÉ |
| V-010 | 1pl | passé transitif | oui | — | à définir | à collecter | — | — | NON TESTÉ |
| V-011 | 2pl | passé transitif | oui | — | à définir | à collecter | — | — | NON TESTÉ |
| V-012 | 3pl | passé transitif | oui | — | à définir | à collecter | — | — | NON TESTÉ |
| V-013 | 1sg–3pl | futur proche | non | voyelle / b / f / m / r / w | à définir | à collecter | — | — | NON TESTÉ |
| V-014 | 1sg–3pl | futur lointain | non | voyelle / b / f / m / r / w | à définir | à collecter | — | — | NON TESTÉ |
| V-015 | 1sg–3pl | passé négatif | non | voyelle / b / f / m / r / w | à définir | à collecter | — | — | NON TESTÉ |
| V-016 | 1sg–3pl | futur négatif | non | voyelle / b / f / m / r / w | à définir | à collecter | — | — | NON TESTÉ |

## 7. Conditions minimales avant de modifier le moteur

- Obtenir une décision explicite du référent sur la valeur de `i` et la forme courte/longue correspondante.
- Faire confirmer séparément l'application de la particule au marqueur futur et au verbe au passé, pour chacune des personnes.
- Faire confirmer le contraste `ma/maxa`, `n'ti/n’taxa`, et le radical vs forme inaccomplie en négation.
- Recueillir au moins un exemple complet par construction, et plusieurs verbes couvrant les initiales pertinentes.
- Distinguer variété régionale, locuteur, source, date et licence.
- Ajouter des tests d'attente uniquement après validation indépendante ; conserver des tests de non-régression pour les phrases exactes du corpus.
- Ne pas fusionner automatiquement les lots candidats externes (grammaire, lexique, audio) et ne pas changer les secrets, le fournisseur IA ou le déploiement Render dans le cadre de cet audit.

## 8. Sources techniques à recontrôler à chaque mise à jour

- `app.js` : `SONINKE_PRONOUNS`, `SONINKE_TENSE_RULES`, `parseFrenchStructure`, `composeSoninkeTranslation`, `grammarAnswer`.
- `data/grammaire/soninke.yaml` : `pronoms`, `temps`, `particules`, `classes.regulier.conjugaison`, règles de négation.
- `tests/voice.test.cjs` : tests de phrases exactes, génération, négation et garde-fou pronominal.
- PR #77, #81 et #82 : travaux candidats, à maintenir distincts de `main` jusqu'à décision explicite de fusion.


## 9. Phrases présentes dans les tests automatisés : statut exact

Les lignes ci-dessous sont des **fixtures d'attente du moteur** dans `tests/voice.test.cjs`. Elles permettent de repérer ce que la suite protège aujourd'hui. Elles ne constituent pas, à elles seules, un oracle linguistique indépendant : le test vérifie que le code produit une chaîne attendue, pas que cette chaîne a été validée par le référent.

| Ligne de test | Déclencheur français | Sortie Soninké attendue par le test | Nature de l'assertion | À ne pas conclure |
|---:|---|---|---|---|
| 228–229 | « je mange le riz chaque jour » | `N wa maro ke yigene koota su` | Composition inaccomplie transitive | Ne valide pas à elle seule la particule ou la variante dialectale |
| 231–232 | « l'enfant a mangé le riz » | `Lemine ke da maro ke n'yige` | Composition passée avec sujet nominal | Ne démontre pas la règle complète des pronoms |
| 233–234 | « tu as bu le lait » | `Anké n'di xati ke m'mini` | Composition passée transitive 2sg | Le test protège une sortie existante ; il ne valide pas toutes les personnes |
| 236–237 | « je suis parti au marché hier » | `N daga saxa daru` | Composition passée intransitive 1sg | Ne couvre pas les autres formes 1sg ni les autres personnes |
| 238–239 | « il est parti au marché hier » | `Aké n'daga saxa daru` | Composition passée intransitive 3sg | Ne valide pas la particule pour les six personnes |
| 241–243 | « tu as mangé le riz » | `anké n'di maro n'yiga` | Correspondance exacte prioritaire dans le corpus | L'assertion vérifie aussi le chemin de récupération ; ne prouve pas l'origine ni la validation indépendante de la donnée |
| 245–246 | « nous ne travaillons pas aujourd'hui » | `O nta golini lenki` | Négation de l'inaccompli | Ne couvre pas les autres marqueurs ni les autres personnes |
| 248–249 | « elle n'a pas bu le lait » | `A ma xati ke mini` | Négation du passé | Ne résout pas la divergence `ma/maxa` |

### Autres observations sur les tests

- Les commentaires des tests qualifient certaines constructions d'« attestées », mais les assertions seules ne donnent pas la fiche de provenance, le locuteur, la variété ni la validation indépendante. Ces métadonnées doivent être reliées à une source avant de promouvoir ces exemples au verdict **ATTESTE**.
- Le test de pronom/audio (lignes 70–82) attend `I` = « vous » et `Iku` = « ils / elles », avec un statut lexical `valide_par_referent_linguistique`. C'est une validation de données lexicales/audio telle que déclarée dans le dépôt ; elle ne résout pas automatiquement l'analyse grammaticale du pronom court `i` dans le YAML et dans `SONINKE_PRONOUNS`.
- Les tests ne couvrent pas actuellement, dans ce fichier, une matrice complète de 12 formes × constructions, ni les constructions imminente, progressive `watia`, demande, `do … me`, futur lointain négatif et variante `n'taxa`.
- La sortie « prière » des lignes 261–267 est explicitement une composition indicative à partir du lexique ; elle ne doit pas être enregistrée comme phrase de référence sans validation distincte.

**Conséquence pour la suite :** conserver ces fixtures comme non-régression du comportement logiciel, mais créer une colonne distincte « référence linguistique indépendante » avant de les utiliser pour modifier ou certifier le paradigme.


## 10. Traçabilité approfondie du conflit `i`

Le test `findAudioInfo('i').francais === 'vous'` ne prouve pas que l'enregistrement audio porte indépendamment cette traduction. Le chargement actuel fusionne plusieurs sources et l'ordre de priorité a un effet direct :

1. le CSV de pronoms validés met à jour l'entrée lexicale normalisée `i` avec la glose « vous » ;
2. le manifeste audio est indexé en utilisant cette entrée lexicale comme glose française associée ;
3. l'enregistrement de la mémoire vocale pour `i`, dont la glose est « ils / elles », n'écrase pas l'entrée existante, car le code conserve la première clé audio indexée ;
4. le test lit ensuite la glose fusionnée via `findAudioInfo`.

| Source | Forme | Glose | Ce que le statut prouve |
|---|---|---|---|
| Lexique principal, ligne 195 | `i` | ils / elles | Glose fournie dans la source lexicale ; définition encore à rédiger/valider |
| Fichier de pronoms validés, ligne 6 | `I` | vous | Validation explicite du référent, mais clé normalisée identique à `i` |
| Manifeste audio, ligne 178 | `i` | pas de glose autonome dans le manifeste | Prononciation déclarée écoutée et validée ; pas l'arbitrage du sens |
| Mémoire vocale | `i` | ils / elles | Glose conservée dans cette source audio, non prioritaire dans l'index final si la clé est déjà chargée |
| Échantillons SIL/IPS | `i` | ils / elles dans plusieurs phrases | Attestations contextuelles issues d'une source dont la licence reste à vérifier |

**Conclusion technique :** le test actuel valide le résultat de la fusion des données, pas la cohérence entre les sources. Il ne faut ni supprimer le test sans remplacement, ni considérer son passage comme la résolution du conflit. Une correction future devra préserver la provenance de chaque glose, empêcher l'écrasement silencieux d'une forme homographe et faire arbitrer explicitement la collision avant toute génération grammaticale.


## 11. Proposition d'architecture pour les formes homographes

Cette section est une proposition de conception, pas une spécification de grammaire et pas une modification du moteur.

### Constat vérifié

- Le fichier `data/source/lexique-homonymes-valides-2026-10-25.csv` ne contient pas de groupe d'homonymes dont la forme est exactement `i` ou `iku`.
- Le dépôt a déjà un mécanisme d'homonymes validés pour d'autres formes, mais il ne faut pas y ajouter `i` sans arbitrage linguistique explicite.
- Le registre `data/source/registre-provenance-licences.csv` classe la source SIL/IPS comme `A_CLARIFIER` : consultation publique observée, mais redistribution, extraction substantielle, intégration publique/commerciale et usage IA non établis.
- Le registre distingue la source `snk_engine`, qui indique CC BY 4.0 sous conditions, de SIL/IPS. Ces deux provenances ne doivent pas être fusionnées dans une même étiquette générique « corpus ».

### Modèle cible recommandé

| Objet | Clé stable proposée | Champs à conserver | Règle |
|---|---|---|---|
| Forme de surface | `surface_form_id` | graphie originale, forme normalisée de recherche, graphie phonétique, casse source | La normalisation sert à retrouver des candidats, jamais à supprimer les distinctions de source |
| Sens lexical | `sense_id` | glose, catégorie, personne/série si applicable, variété, statut, source, citation/identifiant | Plusieurs sens peuvent partager une forme normalisée ; aucune glose ne doit écraser une autre |
| Attestation | `attestation_id` | phrase exacte, traduction, source, identifiant source, licence, variété, statut de validation | Distinguer une phrase de corpus d'un exemple validé directement par le référent |
| Enregistrement audio | `audio_id` | texte prononcé exact, URL, source, type enregistré/synthétique, validation prononciation, licence, locuteur/modèle | Un audio prouve une réalisation sonore ; sa traduction doit avoir sa propre provenance |
| Correspondance forme-sens | `form_sense_link_id` | `surface_form_id`, `sense_id`, contexte ou série de désambiguïsation | Le lien doit être explicite et révisable, jamais déduit de la casse |

### Comportement attendu avant génération

1. La recherche peut retourner plusieurs sens candidats pour une même forme normalisée.
2. Si le contexte ou la variété ne permet pas de choisir, l'assistant expose l'ambiguïté ou demande une précision au lieu de choisir silencieusement.
3. La génération grammaticale n'utilise qu'un sens/personne explicitement résolu et validé pour la construction demandée.
4. L'audio peut être proposé pour la forme prononcée, mais l'interface ne doit pas présenter une traduction comme validée par l'audio si cette glose vient en réalité du lexique.
5. Les sources dont la licence est à clarifier peuvent être utilisées dans un audit interne selon les règles du projet, mais ne doivent pas être réutilisées publiquement ou commercialement sans résolution des droits.

### Migration prudente, par étapes

- Étape A — inventaire en lecture seule : produire un rapport des collisions de clés normalisées et de leurs provenances ; ne pas fusionner les lignes.
- Étape B — tests de provenance : vérifier que l'ordre de chargement ne modifie pas les gloses source et que l'audio n'hérite pas silencieusement d'une glose non liée.
- Étape C — compatibilité : ajouter un index multi-valeurs en parallèle de l'index historique, sans changer les sorties publiques.
- Étape D — arbitrage : faire valider les formes ambiguës par le référent, avec variété, contexte, série et exemples complets.
- Étape E — activation ciblée : n'activer la désambiguïsation que pour les formes disposant de métadonnées suffisantes et de tests basés sur des exemples indépendamment validés.

**Décision pour cette PR :** ne pas modifier `normalizeWord`, `normalizeLexicalKey`, `findAudioInfo`, les CSV de production ni les règles grammaticales dans le cadre de cet audit documentaire. Le problème est identifié, mais une correction logicielle sans modèle de provenance et sans arbitrage pourrait casser des homonymes déjà validés ou donner une fausse certitude.


## 12. Audit statique des collisions de normalisation et des variantes

**Périmètre et méthode.** Contrôle en lecture seule du lexique principal `data/source/lexique-soninke-fr-base.csv`, du manifeste `data/source/manifest-577-review.csv`, du registre d'homonymes validés et de la mémoire audio. Les clés ont été recalculées selon les fonctions actuellement présentes dans `app.js` : `normalizeWord`, `normalizeLexicalKey` et `normalizeSoninkeOrtho`. Les résultats ci-dessous décrivent des collisions techniques, pas des homonymes linguistiques nouvellement validés.

### 12.1. Formes distinctes ramenées à la même clé audio

Sur 5 570 lignes du lexique principal, 12 groupes distincts partagent une même clé `normalizeWord`. Cette fonction retire les marques diacritiques ; elle peut donc rapprocher une forme non marquée et une forme marquée, même lorsque leurs graphies et leurs statuts documentaires diffèrent.

| Clé après `normalizeWord` | Formes présentes dans le lexique | Traductions/statuts observés |
|---|---|---|
| `nke` | `nke` ; `ńké` | « je » / « moi » ; fourni par référent / validé par référent |
| `anke` | `anke` ; `ánkè` | « tu » / « toi » ; fourni par référent / validé par référent |
| `ake` | `ake` ; `àkê` | « il / elle » / « lui, elle, cela » ; fourni par référent / validé par référent |
| `oku` | `oku` ; `ókú` | « nous » / « nous » ; fourni par référent / validé par référent |
| `iku` | `iku` ; `ìkû` | « ils / elles » / « eux, elles » ; fourni par référent / validé par référent |
| `axaku` | `axaku` ; `áxákù` | « vous » / « vous » ; source externe à vérifier / validé par référent |
| `no` | `no` ; `nó` | « là » / « là » ; source externe à vérifier / validé par référent |
| `ken` | `ken` ; `kên` | « cela, celui-là » / « cela, celui-là, celle-là » ; source externe à vérifier / validé par référent |
| `ke` | `ke` ; `ké` | « ceci, celui-ci » / « ceci, celui-ci, celle-ci » ; source externe à vérifier / validé par référent |
| `kame` | `kame` ; `kàmé` | « cent » / « cent » ; source externe à vérifier / validé par référent |
| `wujine` | `wujine` ; `wújìné` | « mille » / « mille » ; source externe à vérifier / validé par référent |
| `fengeɲe` | `fengeñe` ; `fengeɲe` | « hanche » / « hanche, croupe » ; validé par référent / candidat dictionnaire à vérifier |

Le dernier groupe est également fusionné par `normalizeLexicalKey`, qui convertit `ñ` en `ɲ`. Dans `loadAllData`, le dédoublonnage du lexique principal conserve la première ligne rencontrée pour une même clé lexicale. La seconde ligne candidate `fengeɲe` n'est donc pas ajoutée comme entrée distincte dans le tableau chargé.

**Risque de propagation vers l'audio.** L'index de référence construit `entryBySnk` avec `normalizeWord` et conserve la première entrée rencontrée pour chaque clé. La glose associée à un enregistrement peut ainsi être héritée de la première entrée dont la forme est rabattue sur cette clé, sans lien explicite entre l'identifiant de l'enregistrement, la graphie exacte et le sens. L'index audio conserve également le premier enregistrement rencontré pour une clé déjà occupée. Ce comportement est déterministe, mais ne constitue pas une désambiguïsation linguistique.

### 12.2. Collision de clé orthographique dans le manifeste audio

Sur les 577 lignes du manifeste, un groupe distinct est fusionné par `normalizeSoninkeOrtho` :

- `xenne-ne` — identifiant `snk-00531` ;
- `xennene` — identifiant `snk-00532`.

La fonction retire notamment les tirets ; les deux graphies aboutissent donc à la même clé orthographique. L'index `audioByOrtho` ne conserve que la première entrée pour cette clé. Une recherche par variante orthographique peut donc récupérer le premier enregistrement même si l'utilisateur visait l'autre forme. Les deux identifiants restent distincts dans le manifeste ; aucune conclusion linguistique sur leur équivalence n'est tirée ici.

### 12.3. Variantes lexicales rattachées à plusieurs lemmes

Le contrôle des champs `variantes` du lexique principal révèle neuf clés de variantes associées à plusieurs lemmes distincts :

| Variante normalisée | Lemmes associés | État observé |
|---|---|---|
| `bajo` | `bado` ; `bajjo` | deux entrées validées, gloses différentes |
| `yinkolla` | `yime` ; `yinme` | deux entrées de source externe à vérifier |
| `toro` | `torro` ; `taro` | deux entrées de source externe à vérifier |
| `gomme` | `noxo` ; `gonme` | gloses « ventre » / « estomac », statuts à concilier |
| `bolonŋe` | `bolontonŋe` ; `borinŋe` ; `bulunŋe` | trois entrées validées, gloses proches |
| `bagandi` | `bugandi` ; `bugundi` | deux entrées validées, gloses proches |
| `bogu` | `bugu` ; `bukku` | « sortir » / « fermenter » |
| `biyi` | `buya` ; `buyi` | deux entrées validées, glose « brûler » |
| `suuni` | `suuɲe` ; `suuɲi` | « morve » / « se moucher », sources externes à vérifier |

Le chargeur des variantes audio parcourt les entrées dans leur ordre courant et n'ajoute une variante que si sa clé n'est encore présente ni dans `audioByWord` ni dans `audioByVariant`. En présence de plusieurs lemmes, le premier lien rencontré gagne donc silencieusement. Les neuf cas doivent être conservés comme correspondances candidates multiples jusqu'à arbitrage ; il ne faut ni supprimer une variante ni choisir un lemme sur la seule base de l'ordre CSV.

### 12.4. Distinction avec les homonymes déjà arbitrés

Le registre dédié contient 380 lignes d'homonymes réparties en 161 groupes de formes. Ces groupes sont explicitement marqués comme arbitrés par le référent et le chargeur les conserve avec `allowHomonyms: true`. Ils ne doivent pas être confondus avec les collisions de normalisation ou de variantes ci-dessus : une clé identique n'est pas, à elle seule, une preuve d'homonymie, et une collision de variante n'est pas une validation d'équivalence.

### 12.5. Mesures conservatoires et tests à préparer

1. Ne pas modifier les normalisateurs globaux ni l'ordre de chargement dans le cadre de cet audit.
2. Préparer des tests qui vérifient la conservation des graphies source, des sens, des statuts et des identifiants audio avant et après normalisation.
3. Pour chaque index audio, tester explicitement les collisions de clé et exiger une relation forme–sens–audio traçable ; ne pas laisser une glose être présentée comme validée si elle est seulement héritée d'une entrée voisine.
4. Pour les variantes multiples, retourner plusieurs candidats ou une ambiguïté explicite tant qu'un lien unique n'a pas été validé.
5. Pour `fengeñe / fengeɲe`, demander une décision sur la ligne candidate et sa glose avant toute suppression ou fusion.
6. Pour `xenne-ne / xennene`, faire confirmer si les deux enregistrements représentent une seule forme, deux réalisations ou deux entrées distinctes.

**Limite de cette section :** audit statique du contenu et des règles de chargement, sans exécution du navigateur ni mesure de comportement en production. Aucun lexique, manifeste, audio, normalisateur, index runtime ou règle grammaticale n'est modifié par cette section.


### 12.6. Le statut d'attestation peut lui aussi être hérité d'une forme voisine

La fonction `attestationOf(form)` recherche sa première entrée avec `state.entries.find(e => normalizeWord(e.soninke) === key)`. Elle utilise donc la même clé sans diacritiques que l'index audio, au lieu de distinguer la graphie exacte et le sens. Le statut retourné (`referent`, `review` ou `corpus`) est celui de cette première entrée.

Conséquences possibles :
- une forme accentuée validée peut être classée `review` si la forme non accentuée candidate apparaît avant elle ;
- inversement, une forme candidate peut hériter d'un statut `referent` si une forme voisine validée apparaît avant elle ;
- une recherche de glose par forme normalisée peut afficher le premier sens disponible même si la graphie source demandée est différente.

Ce risque est indépendant du fait que les prononciations audio soient correctes. Il concerne la preuve linguistique affichée et le choix de l'entrée retournée. Le test doit donc porter séparément sur la graphie demandée, la ligne source retenue, son statut et sa glose — pas seulement sur la présence d'un audio ou sur le résultat de la normalisation.

**Test de non-régression à préparer (sans l'ajouter au runtime dans cette PR) :** charger deux entrées partageant `normalizeWord` mais ayant des statuts distincts, puis vérifier que chaque graphie exacte conserve son propre statut ; si la requête ne permet pas de choisir une entrée, le résultat doit exposer l'ambiguïté au lieu de reprendre le premier statut. Ajouter le même scénario pour les gloses audio et les variantes multi-lemmes.



## 13. Vérification du chemin réel de chargement et des priorités d'index

Cette section complète l'audit par une lecture des fonctions exactes de `app.js` sur `main`. Elle distingue les trois normalisations : elles ne sont pas interchangeables et n'ont pas le même niveau de perte d'information.

### 13.1. Trois clés, trois comportements

| Fonction | Transformations observées | Risque principal |
|---|---|---|
| `normalizeLexicalKey` | Unicode NFC, `ñ/Ñ → ɲ`, apostrophes typographiques normalisées, tiret remplacé par espace, espaces compactés, minuscules ; les marques combinatoires de ton ne sont pas supprimées | Fusionne notamment `ñ/ɲ`, casse et tiret/espace, mais conserve les diacritiques tonals |
| `normalizeWord` | `ñ/Ñ → ɲ`, Unicode NFD, suppression des marques combinatoires U+0300–U+036F, apostrophes typographiques normalisées, minuscules | Perd les marques diacritiques et rapproche des formes distinctes dans l'index audio et l'attestation |
| `normalizeSoninkeOrtho` | Part de `normalizeWord`, puis rapproche notamment `kh/x`, `ɲ/ny`, `ŋ/ng`, `gn/ny`, `tch/c`, `dj/j`, `ou/u`, certaines séquences `gu`, apostrophes et tirets supprimés | Clé de recherche très permissive : elle doit servir à retrouver des candidats, pas à prouver l'identité d'une forme |

**Correction de portée importante :** les 12 groupes décrits en 12.1 sont des collisions selon `normalizeWord`. Ils ne sont pas tous fusionnés par `normalizeLexicalKey`, qui conserve les marques tonales. Le cas `fengeñe / fengeɲe` est particulier : `ñ` est explicitement converti en `ɲ`, donc ces deux graphies partagent également la clé lexicale stricte. Ne pas généraliser ce comportement à tous les groupes diacritiques.

### 13.2. Ordre de priorité confirmé dans `loadAllData`

La lecture du code confirme le chemin suivant :

1. Le lexique principal est parcouru dans l'ordre CSV. `pushEntry` calcule `normalizeLexicalKey` et ignore une entrée si la clé est déjà dans `seenHeadwords`. Pour les entrées de base, `checkVariants: false`, mais le doublon de forme principale reste éliminé. La première ligne gagne.
2. Les variantes des entrées conservées alimentent `seenVariants` avec `normalizeLexicalKey`. Des lots ultérieurs peuvent être écartés si leur forme principale est déjà connue comme variante.
3. `entryBySnk` est ensuite construit avec `normalizeWord` ; il conserve la première entrée par clé normalisée.
4. Chaque ligne audio du manifeste récupère sa glose française depuis `entryBySnk.get(key)`. L'index `audioByWord` et l'index orthographique `audioByOrtho` ne sont alimentés que si la clé n'existe pas déjà : le premier enregistrement rencontré gagne.
5. Les audios de `voice-memory.json` sont ignorés lorsqu'une clé `audioByWord` existe déjà. Sinon, leur glose peut être obtenue depuis la première entrée lexicale dont `normalizeWord` correspond.
6. L'index des variantes audio parcourt les entrées et n'ajoute une variante que si ni `audioByWord` ni `audioByVariant` ne possède déjà cette clé. Là encore, le premier lien rencontré gagne.

Ce mécanisme rend les résultats reproductibles, mais il transforme l'ordre des fichiers en règle implicite de résolution. Il n'existe pas, dans ce chemin, de décision explicite fondée sur variété, sens, statut de glose, identifiant de source ou validation indépendante.

### 13.3. Deux fonctions d'affichage héritent de la première correspondance

- `findAudioInfo(word)` consulte successivement `audioByWord`, `audioByVariant`, puis `audioByOrtho`, avant d'essayer les alias. Elle retourne un seul objet, même si plusieurs enregistrements candidats partagent la clé.
- `attestationOf(form)` utilise `state.entries.find(e => normalizeWord(e.soninke) === key)`. Le niveau affiché est donc dérivé du premier résultat lexical correspondant à la clé avec perte de diacritiques. L'audio est ensuite recherché séparément avec `findAudioInfo`.

Ainsi, le badge d'attestation et la glose audio peuvent tous deux être déterminés par des premières correspondances, sans garantie que l'entrée lexicale, la forme affichée et l'identifiant audio représentent le même couple forme–sens.

### 13.4. Scénarios de test précis à préparer

Ces scénarios sont des spécifications de test, pas des assertions ajoutées au moteur dans cette PR :

| ID | Montage minimal | Résultat sûr attendu |
|---|---|---|
| PROV-01 | Deux entrées avec graphies tonales distinctes, même `normalizeWord`, statuts différents | Chaque graphie exacte conserve son statut ; une requête qui ne distingue pas les graphies retourne plusieurs candidats ou une ambiguïté |
| PROV-02 | Deux entrées distinctes partageant `normalizeLexicalKey` (ex. variante `ñ/ɲ`) et gloses différentes | Le chargeur ne supprime pas silencieusement le second sens ; la collision est exposée et traçable |
| PROV-03 | Deux enregistrements du manifeste partageant `normalizeWord` mais ayant des identifiants distincts | Les deux identifiants restent consultables ; la recherche ambiguë ne prétend pas avoir identifié un seul audio |
| PROV-04 | Une entrée lexicale et une ligne de manifeste avec même clé normalisée mais source/glose non alignées | La glose de l'audio n'est pas déclarée validée par simple héritage de la première entrée |
| PROV-05 | Deux lemmes déclarant la même variante | La recherche renvoie les deux liens candidats, sauf arbitrage explicite enregistré |
| PROV-06 | Deux variantes distinctes partageant seulement `normalizeSoninkeOrtho` | La normalisation orthographique retourne des candidats ; elle ne fusionne ni sens, ni attestation, ni identité audio |
| PROV-07 | Inversion contrôlée de l'ordre de deux lignes CSV candidates | Les résultats sémantiques et les statuts ne changent pas ; si l'ordre change le résultat, le test doit échouer |
| PROV-08 | Entrée audio présente dans le manifeste et entrée correspondante dans `voice-memory.json` | La priorité de source est explicite et testée ; aucune glose n'est empruntée sans lien de provenance |

### 13.5. Décision de mise en œuvre

Le correctif futur devra séparer au minimum : graphie source, clé de recherche, identifiant de sens, identifiant d'attestation, identifiant audio et relation explicite entre ces objets. Les normalisations permissives pourront générer des candidats, mais ne devront plus décider seules d'une glose, d'un statut d'attestation ou d'un audio unique.

**Aucun changement runtime n'est inclus ici.** Cette section ne modifie ni les données, ni les fonctions, ni les tests applicatifs. Elle précise les conditions d'un correctif isolé qui pourra être testé sans modifier globalement la grammaire.



## 14. Audit de la valeur probante des tests audio existants

### 14.1. Assertion qui valide une glose héritée

Dans `tests/voice.test.cjs`, le test vérifie explicitement :

```js
assert.equal(evaluate("findAudioInfo('i').francais"), "vous",
  "La glose audio de I doit suivre la validation du référent");
```

Cette assertion vérifie le résultat final de la fusion des index, mais pas la provenance indépendante de la glose. Le chemin de chargement observé dans `app.js` explique pourquoi :

1. Le manifeste audio fournit l'identifiant et le texte de l'enregistrement.
2. La glose est attribuée depuis `entryBySnk`, indexé par `normalizeWord`.
3. La normalisation met `I` et `i` sur la même clé.
4. L'entrée lexicale retenue peut être celle de `I` (« vous »).
5. `findAudioInfo('i')` retourne alors cet objet audio avec la glose héritée.

Le test peut donc passer même si le manifeste source et les autres données documentaires donnent une glose différente à la forme minuscule `i`. Il démontre la cohérence du résultat du chargeur avec la priorité actuelle, pas la validité linguistique indépendante de la glose audio.

### 14.2. Ce que le test établit et ce qu'il n'établit pas

| Affirmation | Établie par l'assertion actuelle ? |
|---|---|
| `findAudioInfo('i')` retourne une information audio | Oui, indirectement si la propriété existe et que l'assertion passe |
| La glose calculée est « vous » | Oui, pour le résultat courant du chargeur |
| La source audio elle-même porte la glose « vous » | Non |
| L'identifiant audio correspond sans ambiguïté au pronom validé `I` | Non |
| Le conflit documentaire `i` / `I` est résolu | Non |
| La validation de prononciation valide également la traduction | Non |

Le test de `iku` ne suffit pas non plus à démontrer l'absence de collisions : il contrôle seulement la glose finale retournée par l'index.

### 14.3. Proposition de remplacement des tests

Ne pas supprimer brutalement l'assertion existante : elle protège actuellement un comportement de compatibilité et son retrait pourrait masquer une régression. La remplacer, dans une PR runtime distincte, par des assertions séparant explicitement :

- l'identifiant audio et le texte exact du manifeste ;
- la graphie lexicale exacte ;
- la glose de la ligne lexicale ;
- la source et le statut de cette glose ;
- le statut de validation de prononciation de l'audio ;
- la relation explicite entre l'audio, la forme et le sens.

Pour le cas `i/I`, le test doit vérifier que le moteur ne transforme pas une glose héritée en preuve indépendante. Tant que l'arbitrage du référent n'est pas disponible, le résultat ambigu doit être signalé ou la glose audio omise, sans effacer les deux enregistrements source.

### 14.4. Contrôle du périmètre CI

Le workflow `.github/workflows/validate-app.yml` déclenche les validations sur les modifications de `app.js`, `index.html`, `voice-config.js`, `tests/voice.test.cjs`, `tests/ui.test.cjs` et du workflow lui-même. Il ne surveille pas le chemin documentaire `docs/audits/**`. Une modification de ce seul audit ne déclenche donc pas ce workflow.

**Décision :** conserver cette constatation dans la PR documentaire ; ne pas modifier l'assertion dans cette PR. La future PR runtime devra modifier simultanément le comportement et les tests, puis déclencher la CI applicative. Aucun résultat de test n'est revendiqué pour cette analyse statique.



## 15. Inventaire complémentaire des assertions de test sensibles à la provenance

Une recherche ciblée dans `tests/voice.test.cjs` sur `findAudioInfo`, `attestationOf`, `normalizeWord` et `normalizeLexicalKey` a identifié dix assertions ou groupes d'assertions directement concernés par ces chemins.

### 15.1. Assertions audio

- `findAudioInfo('i').francais === "vous"` : résultat fusionné, ne prouve pas la provenance de la glose (analyse détaillée en section 14).
- `findAudioInfo('iku').francais === "ils / elles"` : vérifie également la glose finale, sans prouver à elle seule le lien indépendant entre audio, graphie et sens.
- La boucle des 17 traductions audio vérifie existence de l'audio, visibilité dans `audioList`, `traduction_statut` et glose française. Ces assertions sont utiles pour la non-régression des valeurs courantes, mais le test doit encore vérifier que le statut et la glose sont reliés à la bonne ligne source et au bon identifiant audio, pas uniquement à l'objet fusionné retourné par `findAudioInfo`.

### 15.2. Assertions de recherche lexicale

- Les assertions qui exigent une seule entrée normalisée pour `biyaade` et `bolonŋe` contrôlent une cardinalité dans les résultats courants. Elles ne doivent pas devenir une règle générale interdisant plusieurs sens : les homonymes explicitement arbitrés sont un cas séparé et doivent rester préservés.
- Les contrôles `segeñe` et `segene` vérifient deux résultats de recherche distincts et sont des exemples utiles de non-fusion. Ils ne couvrent pas les collisions où les formes ont la même clé normalisée.

### 15.3. Assertions d'attestation

Les trois tests explicites `referent`, `review` et `unknown`, ainsi que les deux cas `composed`, vérifient les catégories retournées. Ils ne testent pas encore le cas où deux entrées partageant `normalizeWord` portent des statuts différents. Il faut ajouter un scénario contradictoire synthétique pour empêcher que `Array.find` transforme l'ordre des entrées en arbitrage implicite.

### 15.4. Stratégie de correction des tests

Ne pas remplacer les tests actuels par des attentes plus permissives. Conserver les protections de comportement qui restent pertinentes, puis ajouter des fixtures synthétiques contrôlées dans lesquelles :
- deux formes partagent une clé de recherche mais ont des identifiants, graphies et statuts distincts ;
- les mêmes fixtures sont chargées dans les deux ordres ;
- deux audios possèdent des identifiants distincts et des validations de prononciation distinctes ;
- la glose française est absente de la ligne audio tant qu'aucune relation forme–sens validée n'est fournie ;
- un homonyme explicitement autorisé demeure multi-valeur après chargement.

Le test doit comparer les identifiants et les provenances attendus, pas uniquement la glose finale.

**Périmètre :** inventaire statique de la suite actuelle ; aucun test n'a été exécuté ni modifié par cette section. Le futur correctif devra être réalisé dans une PR applicative distincte, afin que le workflow CI soit déclenché par les chemins qu'il surveille.


## 16. Vérification du chemin réel de chargement des entrées et des audios

Cette section complète les sections 13 à 15 à partir d'une lecture du `app.js` de `main` et de `tests/voice.test.cjs`. Elle décrit le comportement du code observé ; elle ne constitue pas une validation linguistique.

### 16.1. Première entrée gagnante dans le lexique

La fonction locale `pushEntry` calcule `normalizeLexicalKey(snk)` et refuse une entrée lorsque cette clé figure déjà dans `seenHeadwords`, sauf si `allowHomonyms: true`. Le lexique de base est parcouru en premier, puis les lots complémentaires. Les homonymes explicitement arbitrés sont chargés ensuite avec `allowHomonyms: true`.

Conséquences vérifiables :

- l'ordre des sources est une priorité technique implicite pour les entrées ordinaires ;
- les homonymes du fichier dédié sont une exception explicite à cette déduplication ;
- les mises à jour ultérieures des pronoms, de la liste lexicale validée et de la numération recherchent une seule entrée avec `entries.find(...normalizeLexicalKey...)` et modifient cette première entrée ;
- ces mises à jour ne sélectionnent pas un sens à partir d'un identifiant d'attestation ou d'un lien forme–sens.

Le code ne doit donc pas traiter « première entrée trouvée » comme un arbitrage linguistique général.

### 16.2. Construction de l'index audio du manifeste

Le chargeur construit `entryBySnk` à partir de `state.entries` avec `normalizeWord`. Il conserve la première entrée rencontrée pour chaque clé. Pour chaque ligne de manifeste retenue par le registre d'audit, il crée un objet audio contenant l'identifiant, le texte exact, l'URL et une glose calculée depuis cette entrée, si elle existe.

Les index `audioByWord` et `audioByOrtho` sont eux aussi alimentés seulement si la clé n'existe pas déjà. Le manifeste peut donc conserver plusieurs lignes dans `audioList`, tandis que la recherche par clé normalisée retourne un seul objet.

### 16.3. Priorité et fusion de voice-memory

Le fichier `data/voice-memory.json` est ensuite parcouru. Une entrée est ignorée si `audioByWord` possède déjà sa clé normalisée. Sinon, le chargeur reprend l'objet de mémoire et sa glose, avec une exception : si la première entrée lexicale correspondante est un pronom personnel marqué comme validé par le référent, la glose lexicale remplace la glose fournie dans la mémoire audio.

Ce mécanisme peut produire un résultat techniquement cohérent avec la priorité du lexique tout en masquant une collision de graphie. Il ne prouve pas que le texte exact, le sens et l'identifiant audio sont liés par une attestation indépendante. Les variantes lexicales sont ensuite indexées à partir de l'audio trouvé pour leur entrée ; la première clé de variante disponible gagne.

### 16.4. Scénarios de test runtime à dériver de ce chemin

| ID | Montage contrôlé | Propriété à vérifier |
|---|---|---|
| LOAD-01 | Deux entrées avec même `normalizeLexicalKey`, identifiants et gloses différents | La déduplication ne doit pas faire passer une priorité de fichier pour une validation linguistique |
| LOAD-02 | Deux entrées avec même `normalizeWord`, mais graphies exactes différentes (notamment `I` / `i`) | La recherche doit signaler la collision ou préserver les candidats ; elle ne doit pas attribuer silencieusement le sens de l'une à l'autre |
| LOAD-03 | Deux lignes du manifeste avec même clé normalisée et IDs distincts | Les IDs restent inspectables ; la recherche ambiguë n'est pas assimilée à un audio unique certain |
| LOAD-04 | Même forme présente dans manifeste et voice-memory, avec gloses différentes | La priorité de source et la raison de la glose retenue sont explicites et testées |
| LOAD-05 | Pronom validé et forme audio partageant une clé normalisée | La validation du pronom ne doit pas être interprétée comme validation de la traduction de chaque audio homographe |
| LOAD-06 | Deux variantes lexicales reliées à des lemmes différents | Les candidats concurrents ne sont pas supprimés sans arbitrage explicite |
| LOAD-07 | Inversion de l'ordre des entrées ordinaires | Les résultats sémantiques ne changent pas ; si l'ordre change une glose ou un statut, le test doit révéler cette dépendance |

### 16.5. Limite de la preuve et décision

Le fichier de mémoire audio contient ses propres champs `text`, `url`, `kind` et parfois `francais`. Le manifeste contient notamment `id`, `text`, `source`, `license`, `human_pronunciation_validation` et `human_notes`. Ces deux sources documentent des aspects différents : la présence et la validation de prononciation d'un audio ne suffisent pas à certifier automatiquement sa glose lexicale.

Pour le conflit `I` / `i`, conserver les graphies exactes et les identifiants sources. Ne pas corriger le résultat en remplaçant globalement « vous » par « ils / elles », ni l'inverse, sans arbitrage du référent. La solution applicative devra séparer l'identité audio, la forme exacte, le sens, la glose, le statut de prononciation et leur relation explicite.

**Périmètre :** audit statique du chargeur et des fichiers consultés. Aucun code applicatif, fichier de données, test ou configuration n'a été modifié. Aucun test runtime n'est revendiqué par cette section.


## 17. Portée exacte du garde-fou de la PR #81

La lecture du patch courant de la PR #81 (`1d5198e619f3b77d1aa869f28b6a0c2e5bb90344`) confirme un garde-fou utile mais circonscrit :

- `hasUnresolvedPronounConflict` reconnaît le pronom de 3e personne du pluriel court `i` comme conflit non résolu ;
- `composeSoninkeTranslation` refuse de composer une phrase avec ce pronom ;
- `grammarAnswer` suspend également la traduction grammaticale française concernée ;
- les tests ajoutés vérifient le blocage de la 3e personne du pluriel et l'absence de blocage de la 2e personne du pluriel.

Ce patch ne modifie pas, dans le diff examiné, `normalizeWord`, `attestationOf`, `findAudioInfo`, `entryBySnk`, ni les index audio. Il ne résout donc pas le conflit dans la recherche directe d'un mot isolé, dans l'attribution d'une glose audio ou dans l'affichage d'une entrée lexicale. Il protège la composition grammaticale, pas l'ensemble du pipeline lexical/audio.

**Conséquence de revue :** la PR #81 est une mesure de réduction du risque pour les phrases composées, mais elle ne doit pas être présentée comme une résolution générale du cas `i/I`. Les scénarios LOAD-02, LOAD-03 et LOAD-05 restent nécessaires. Conserver la distinction entre :
1. blocage de la composition 3pl (couvert par le patch #81) ;
2. désambiguïsation lexicale du mot isolé (non couverte par ce patch) ;
3. liaison indépendante de l'audio, de la forme exacte et de la glose (non couverte par ce patch).

**État consulté :** PR #81 ouverte, non fusionnée ; PR #77 et PR #82 également ouvertes et non fusionnées. Cette section est documentaire ; aucun changement n'est apporté à ces PR.


## 18. Confrontation des trois sources pour la forme exacte `i`

Une confrontation directe des fichiers versionnés de `main` apporte un cas concret, au-delà des fixtures synthétiques :

1. `data/source/pronoms-personnels-valides-2026-10-25.csv` contient la forme exacte `I` avec la glose `vous`, statut `valide_par_referent_linguistique`.
2. `data/source/manifest-577-review.csv` contient l'enregistrement `snk-00177`, texte exact `i`, dont la prononciation est marquée `validee_100_par_referent`. Cette ligne documente la validation de prononciation, pas une traduction française.
3. `data/voice-memory.json` contient l'objet audio exact `text: "i"`, `url: "audio/snk-00177.wav"`, avec la glose propre `francais: "ils / elles"`.
4. Le lexique grammatical source `SNK-GRM-0012` décrit également `i` comme pronom personnel de troisième personne du pluriel, « ils, elles, leur ».

### Effet exact du chargeur observé

Le chemin de chargement révèle une étape supplémentaire importante. Le lexique de base contient une entrée dont la graphie stockée est exactement `i`, avec la glose « ils / elles ». Ensuite, la boucle qui importe `pronoms-personnels-valides-2026-10-25.csv` cherche une entrée existante avec `normalizeLexicalKey(entry.soninke) === normalizeLexicalKey(row.soninke)`. Pour la ligne source `I` → « vous », elle trouve donc l'entrée `i` déjà présente et exécute `Object.assign(existing, validated, { francais })` sans remplacer `existing.soninke`. La forme stockée reste `i`, mais sa glose, sa catégorie, sa source et son statut sont écrasés par la validation de la ligne `I`.

Au chargement du manifeste, `entryBySnk` retient ensuite cette entrée désormais stockée comme `i`, avec la glose « vous ». L'objet audio `snk-00177` hérite ainsi de « vous », puis la ligne `voice-memory.json` de même clé est ignorée par `state.audioByWord.has(key)`.

Le test historique `findAudioInfo('i').francais === "vous"` reflète donc une chaîne de fusion logicielle : une validation fournie pour la graphie source `I` a été appliquée à l'entrée de base `i` parce que la clé normalisée est identique. Ce test ne prouve pas que la glose « vous » appartient à l'enregistrement exact `i`.

### Conclusion de provenance

- `I` → `vous` est une validation lexicale explicite du référent.
- `i` → `ils / elles` est présent dans la mémoire audio et dans le fichier grammatical ; l'enregistrement `snk-00177` a une prononciation validée.
- La validation de prononciation de `snk-00177` ne doit pas être interprétée comme arbitrage de la traduction du pronom.
- La normalisation qui fusionne les deux graphies explique le conflit logiciel, mais ne permet pas de trancher la règle linguistique dans tous les contextes.

**Correctif sûr à préparer :** préserver la graphie exacte et l'identifiant de chaque enregistrement ; ne pas recopier une glose d'une entrée homographe par normalisation seule ; lorsque le moteur ne peut pas établir une relation forme–sens sans ambiguïté, omettre la glose ou présenter les candidats avec leur provenance. Ne pas supprimer le WAV, la ligne manifeste, la mémoire audio ni les attestations grammaticales.

**Périmètre :** comparaison des fichiers versionnés de `main` et du chemin de chargement dans `app.js`. Aucun fichier source de données ni code applicatif n'a été modifié dans cette section.


## 19. Perte de la graphie source lors de l'import des pronoms validés

L'inspection du chargeur complet (app.js, étape 7 de l'import lexical) confirme le mécanisme de fusion :

- La source lexicale de base contient `SNK-GRM-0012;i;ils / elles;...`.
- La source de pronoms validés contient `SNK-PRON-2026-0005;I;vous;...`.
- La boucle d'import des pronoms calcule une clé avec `normalizeLexicalKey`, puis recherche une entrée existante avec la même clé normalisée.
- Si une entrée existe, le code applique `Object.assign(existing, validated, { francais })`. Il ne remplace ni `existing.soninke` ni son identifiant.
- Comme la clé normalisée de `i` et `I` est identique, la ligne validée `I` modifie l'entrée préexistante `i`. Le moteur ne conserve alors plus, dans cette entrée runtime, la distinction entre la graphie source et la ligne de validation qui a fourni la glose.

Ce point est distinct de la collision de l'index audio : même avant la construction de `entryBySnk`, l'identité de la forme lexicale a déjà été perdue lors de la fusion des deux sources. La suite du pipeline propage ensuite cette glose vers l'audio manifeste.

### Implications techniques

1. La provenance doit être conservée au niveau de chaque assertion (forme, sens, statut, source), pas uniquement au niveau de l'objet lexical fusionné.
2. Une ligne validée ne doit pas écraser une entrée homographe sur la seule égalité d'une clé qui supprime la casse ou d'autres distinctions de surface.
3. Il faut préserver les deux enregistrements sources et signaler le conflit ; ne pas décider automatiquement que la casse est une distinction linguistique, ni qu'elle est insignifiante.
4. Le test doit vérifier la provenance de la glose finale et la conservation des identifiants/graphies sources, et non uniquement la valeur renvoyée par `findAudioInfo`.
5. Le correctif runtime devra couvrir à la fois l'import lexical des pronoms et la liaison audio. Corriger seulement `entryBySnk` ou `findAudioInfo` ne suffit pas.

**Validation de cette section :** lecture des deux CSV versionnés, du code exact d'import des pronoms (lignes 4218–4243), du code de construction de `entryBySnk` et du chargement des deux sources audio. Analyse documentaire uniquement ; aucun code applicatif, lexique, YAML ou audio modifié.
