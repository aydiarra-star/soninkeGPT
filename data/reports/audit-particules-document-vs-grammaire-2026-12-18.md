# Audit de cohérence — particules et marqueurs grammaticaux du document

Date : 2026-12-18  
Branche : `feat/mots-soninke-categories-2026-12-18`  
Sources comparées : bloc « Particules et marqueurs grammaticaux » du document importé, `data/reports/collisions-mots-document-2026-12-18.csv`, lexique de base et `data/grammaire/soninke.yaml`.  
Nature : audit documentaire et de cohérence interne. Le YAML est la référence grammaticale confirmée du projet ; les formes du document ne sont pas promues par cet audit.

## Comparaison des formes

| Forme du document | Description documentaire | Donnée du YAML confirmé | Résultat et précaution |
|---|---|---|---|
| `da` | Marqueur de transitivité | `past_object_da` : passé avec objet ; commentaire : `da` et `di` s'emploient l'un pour l'autre ; `particule_verbe: true` | Le document donne une étiquette plus générale que la règle actuellement enregistrée. Ne pas remplacer le nom de construction du YAML par « transitivité » seule. Conserver la forme et demander des exemples contrastifs. |
| `na` | Marqueur du subjonctif / infinitif transitif | `demande` et `demande_objet`, marqueur `na` ; exemples `a na yige`, `anke na n'sefe` | Recouvrement partiel : le YAML décrit une construction de demande. La catégorie « subjonctif / infinitif transitif » du document n'est pas équivalente à elle seule. Ne pas élargir la règle sans exemples. |
| `la / yi` | Postposition multifonction | Le YAML décrit `yi` comme marqueur d'action en cours et indique l'équivalence de `wa`, `yi` et `fayi` dans les constructions concernées. Aucune règle équivalente pour `la` n'est établie dans l'extrait contrôlé. | Séparer l'analyse de `la` de celle de `yi`. Ne pas transférer à `la` les propriétés grammaticales de `yi`. |
| `fe` | Prédicatif nominal négatif | Pas de règle `fe` dans le bloc de conjugaison YAML contrôlé ; collision lexicale SNK-LEX-2034 : « marqueur négatif d'existence ». | La description est à rapprocher du lexique existant, mais l'absence de règle dans le YAML ne prouve ni l'invalidité ni la portée exacte. Laisser en revue. |
| `feti` | Prédicatif nominal négatif de la relation | SNK-LEX-2079 : copule de négation / auxiliaire nominal marquant négation et non-identité ; pas de règle détaillée dans le bloc YAML contrôlé. | Forte proximité descriptive. Garder la distinction entre négation existentielle et négation d'identité ; exiger des exemples minimaux. |
| `ntaxa` | Négation « ne… plus » / négation d'arrêt | YAML : `future_negative_ntaxa`, marqueur `n'taxa rini`, variante confirmée de la négation du futur proche. SNK-LEX-3923 contient aussi une glose « ne plus, jamais » et une copule négative attributive. | Les sources couvrent potentiellement plusieurs constructions. Ne pas réduire `n'taxa rini` à un simple adverbe « ne plus » ni fusionner la copule et la négation verbale sans phrases. |
| `ba` | Marqueur interrogatif final | SNK-LEX-0232 regroupe aussi appellation honorifique, diminutif de `faaba` et emploi « en ce qui concerne ». Aucun paradigme interrogatif final n'est défini dans le YAML contrôlé. | Risque de polysémie ou d'homonymie. Garder les emplois distincts et demander des exemples de questions complètes. |
| `xa` | « Mais », explicitement distingué de `xa` « vous » | YAML : `xa` est le pronom diminutif de 2e personne du pluriel ; les pronoms diminutifs ne prennent pas la particule. | La distinction documentaire est essentielle. Ne pas fusionner la conjonction et le pronom ; la forme seule ne permet pas de trancher. |
| `ni` | Copule d'identification | Le lexique SNK-LEX-3901 rapproche `ni` de « vaincre, gagner / convaincre ». Le YAML contrôlé ne définit pas ici une copule d'identification `ni`. | Conserver la fonction grammaticale candidate séparée du verbe lexical ; demander des exemples d'identification et des contrastes avec les autres copules. |
| `di` | « Dans » | YAML : `past_object`, passé avec objet ; SNK-GRM-0018 comprend « dans, à, de, en » et passé avec objet. | Le document et les sources internes montrent plusieurs fonctions. La glose spatiale ne doit pas effacer l'emploi grammatical, et inversement. |
| `gaa` | Inaccompli, contraction de `ga wa` | SNK-LEX-2256 : subordonnant imperfectif. Le YAML contrôlé définit `wa` et d'autres marqueurs d'action en cours, mais pas de règle explicite `gaa` dans le bloc examiné. | Ne pas inférer une contraction productive de `ga wa` sur la seule note documentaire. Demander des occurrences contextualisées et vérifier segmentation/ton. |

## Contrôles de cohérence à retenir

1. **Ne pas confondre forme et fonction.** Les formes courtes `xa`, `ba`, `ni`, `na` et `di` peuvent avoir des emplois distincts selon leur position et leur construction.
2. **Respecter le YAML confirmé.** Pour `da/di`, `na`, `yi/wa/fayi` et `n'taxa rini`, conserver exactement les règles déjà confirmées ; ne pas leur substituer une étiquette simplifiée tirée du document.
3. **Séparer les analyses non couvertes.** `la`, `fe`, `feti`, `ba`, `ni` et `gaa` nécessitent des exemples supplémentaires avant toute règle normative.
4. **Exiger des phrases complètes.** Chaque nouvelle analyse doit être accompagnée de la phrase soninkée, de sa traduction, de la segmentation proposée, du contexte et de la validation du référent.
5. **Ne pas utiliser les candidats comme règles de composition.** Les entrées du document restent `candidat_document_a_verifier` ; elles ne doivent pas alimenter le conjugueur comme règles confirmées.

## Décisions

- Aucune modification du YAML, du lexique, de l'application ou des tests de grammaire.
- Aucune promotion de candidat et aucune fusion de sens.
- Les divergences ci-dessus sont enregistrées comme points de revue ; elles ne changent pas les règles actuellement confirmées.
- Les entrées et variantes d'origine restent conservées.

## Conclusion

Le document apporte des étiquettes utiles, mais plusieurs d'entre elles sont plus générales que les constructions confirmées du projet. Les points les plus sensibles sont `da/di`, `na`, la distinction `la` vs `yi`, les deux emplois de `xa`, et la portée de `ntaxa`. Le moteur doit continuer à s'appuyer sur les règles confirmées du YAML et refuser de composer lorsqu'une construction manque de preuve.
