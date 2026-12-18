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

Le fichier YAML et le mapping JS associent actuellement `i` à 3pl. Des éléments du lexique/audio précédemment audités associent toutefois `I` à 2pl (« vous ») et `Iku` à 3pl. Le corpus contient également une autre occurrence de `i`. Ce conflit ne peut pas être arbitré par une recherche de chaîne ou par un test de code.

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
| Passé avec objet | `di` + objet + particule sur verbe | branche transitif générique choisit `n'di` ou `da` | DIVERGENCE de paradigme à arbitrer |
| Passé avec objet `da` | `da` + objet + particule sur verbe | branche transitif choisit `da` pour 3sg/3pl et sujets nominaux | À CONFIRMER : règle plus générale que le cas de test |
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
