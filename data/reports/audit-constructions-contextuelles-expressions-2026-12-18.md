# Audit des constructions contextuelles et des expressions complètes

Date : 2026-12-18  
Branche : `feat/mots-soninke-categories-2026-12-18`  
Périmètre : phrases-témoins SNK-LEX-6018 à 6027, proverbes SNK-LEX-6029 à 6039 et devinettes SNK-LEX-6048–6049 ; comparaison avec `data/grammaire/soninke.yaml` et le lexique courant.  
Nature : contrôle documentaire et de cohérence interne. Cet audit ne constitue pas une validation linguistique indépendante.

## Principe de traitement

Les phrases complètes sont des unités de contexte, pas des exemples automatiquement analysés par le conjugueur. Une traduction fournie dans le document est conservée comme telle ; une glose « À préciser » ou « fragment inachevé » reste incomplète. Aucune segmentation, traduction ou règle productive n'est ajoutée par inférence.

## Phrases-témoins grammaticales

| ID | Forme conservée | Point d'observation | Décision prudente |
|---|---|---|---|
| SNK-LEX-6018 | `Yugon da alimaamin kuuñi` | Traduction fournie : « Yugon a fait saluer l'imam ». La séquence contient `da`, dont le YAML décrit par ailleurs un passé avec objet, tandis que le document la classe dans un bloc de phrases-témoins. | Garder la phrase complète et sa traduction source. Ne pas conclure que `da` est ici le marqueur de passé avec objet : la structure causative apparente demande une analyse dédiée. |
| SNK-LEX-6019 | `A ga wa riini, o ñ i yigene` | La note documentaire mentionne une contraction `ga wa → gaa`, mais la phrase enregistrée conserve les deux formes séparées. Elle contient également une séquence `ñ i` dont la segmentation n'est pas résolue ici. | Ne pas réécrire en `gaa`, ni souder ou séparer autrement les éléments. Demander une lecture audio et une segmentation validée. |
| SNK-LEX-6020 | `Fulle fe, sooninken yaani` | Phrase-témoin associée à la négation `fe`, sans traduction complète. Le lexique décrit un emploi négatif existentiel, mais le YAML de conjugaison ne donne pas de règle détaillée pour cette construction. | Conserver « À préciser ». Ne pas fabriquer de traduction ni une règle de négation nominale. |
| SNK-LEX-6021 | `Ke yugo feti Hayiranke` | Phrase-témoin associée à `feti), rapproché dans le lexique d'une négation de copule / non-identité. | Ne pas assimiler automatiquement `feti` à `fe`. La phrase doit être traduite et contrastée par un locuteur. |
| SNK-LEX-6022 | `Sira ntaxa maaro sorono` | Le document associe `ntaxa` à une négation « ne… plus ». Le YAML confirme précisément `n'taxa rini` dans une construction de futur proche négatif ; cette phrase ne reproduit pas cette séquence telle quelle. | Ne pas étendre la règle `n'taxa rini` à toute occurrence de `ntaxa`. Vérifier l'apostrophe, la segmentation, la portée et la traduction avec le référent. |
| SNK-LEX-6023 | `Siidi saxu ba ?` | Phrase-témoin de l'interrogatif final `ba`. Le lexique comporte d'autres emplois de la forme `ba`, sans paradigme interrogatif établi dans le YAML contrôlé. | Garder l'emploi interrogatif comme hypothèse contextuelle, sans fusion avec les autres entrées `ba`. Traduction manquante. |
| SNK-LEX-6024 | `Xori jaxen ma ñecce ke yiga ?` | Phrase associée à `xori`, mais sans traduction. La séquence complète ne permet pas, seule, de fixer la fonction de chaque élément. | Ne pas attribuer une fonction grammaticale à `xori` ni compléter la phrase. |
| SNK-LEX-6025 | `Tooka yige, xa a ma hagu siri` | Phrase associée à `xa`. Le YAML définit `xa` comme pronom diminutif de 2e personne du pluriel ; le document distingue aussi un `xa` conjonctif (« mais »). | Conserver la phrase entière sans décider si cette occurrence est conjonction, pronom ou autre emploi. Ne pas modifier le paradigme pronominal. |
| SNK-LEX-6026 | `Nke ni wolofollenme` | Phrase associée à une copule `ni), non établie comme règle dans le bloc grammatical contrôlé. | Ne pas extrapoler une règle générale de copule à partir de cette seule phrase. Traduction et contexte requis. |
| SNK-LEX-6027 | `Dawuda daga Xaayi ya` | Phrase associée à une focalisation `ya), non décrite dans le YAML contrôlé. | Garder l'étiquette documentaire comme piste, pas comme règle validée. Demander des phrases contrastives avec et sans `ya`. |

## Expressions, proverbes et devinettes

- SNK-LEX-6029 à 6038 : les proverbes sont conservés comme énoncés complets. Leurs traductions sont celles du document ; elles ne servent pas à dériver automatiquement des sens lexicaux pour chaque mot.
- SNK-LEX-6035 contient une variante complète entre parenthèses. La variante est une donnée de la phrase, pas une autorisation de normaliser la forme principale.
- SNK-LEX-6037 présente des apostrophes dans `an' danpu` et `an'xa`. Ne pas normaliser ces graphies en clitiques ou particules sans validation orthographique.
- SNK-LEX-6038 est un récit-proverbe long. Le traiter comme une seule unité textuelle ; ne pas le découper en plusieurs proverbes ou phrases autonomes sans ponctuation/contextualisation source.
- SNK-LEX-6039 reste explicitement un fragment inachevé ; aucune suite n'est proposée.
- SNK-LEX-6048 et 6049 restent des devinettes complètes avec leurs réponses/traductions documentaires. Leur structure interrogative ne suffit pas à créer une règle générale.

## Contrôles de représentation à maintenir

1. **Expression complète prioritaire** : conserver la forme originale, sa ponctuation, ses variantes et sa traduction dans le même enregistrement.
2. **Pas d'analyse morphologique automatique sur candidat** : les phrases candidates ne doivent pas alimenter le conjugueur ni valider une particule.
3. **Pas de contraction inférée** : `ga wa` ne devient pas `gaa` sans attestation explicite et validation.
4. **Pas de normalisation des apostrophes** : les séquences `n'taxa`, `an'` et les particules doivent rester telles que la source les donne jusqu'à arbitrage.
5. **Ne pas confondre lexique et syntaxe** : une forme courte présente dans une phrase peut être homonyme d'un pronom, d'une particule ou d'un mot lexical.
6. **Métadonnées d'incertitude** : les entrées restent `candidat_document_a_verifier`; les phrases sans traduction restent « À préciser » et le fragment reste fragmentaire.

## Décisions

- Aucune modification du lexique, du YAML grammatical, du moteur, des traductions ou des statuts.
- Aucune fusion, segmentation ou normalisation supplémentaire.
- Les dix phrases-témoins et expressions du périmètre restent consultables sous leur forme documentaire.
- Les validations nécessaires sont : audio lent de chaque phrase, traduction littérale par le référent, segmentation mot à mot, contexte d'énonciation, puis exemples minimaux pour les marqueurs `da`, `ga wa`, `fe/feti`, `ntaxa`, `ba`, `xa`, `ni` et `ya`.

## Conclusion

Le corpus contient déjà des phrases utiles pour améliorer la compréhension contextuelle, mais elles ne sont pas encore des règles grammaticales exploitables. La bonne étape est de préserver ces phrases comme exemples candidats, puis de faire valider leur segmentation et leur traduction avant de les transformer en données d'entraînement ou en règles de génération.
