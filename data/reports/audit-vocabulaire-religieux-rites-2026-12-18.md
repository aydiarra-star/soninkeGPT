# Audit ciblé — vocabulaire religieux, prières et rites

Date : 2026-12-18  
Branche : `feat/mots-soninke-categories-2026-12-18`  
Base de comparaison : collisions du document consignées dans `data/reports/collisions-mots-document-2026-12-18.csv`.  
Périmètre : comparer les formulations du document aux gloses déjà présentes pour les termes religieux. Il s'agit d'un audit de cohérence documentaire, pas d'une validation théologique ou linguistique indépendante.

## Comparaisons

| Forme | Glose du document | Glose existante | Analyse prudente |
|---|---|---|---|
| `salle` | Prière (acte rituel) ; fête | SNK-LEX-4243 : prière / fête, cérémonie | Recouvrement direct. Le document explicite deux contextes possibles ; conserver les deux sens et vérifier les exemples qui distinguent acte rituel et célébration. Pas de doublon à créer sur cette seule base. |
| `duwaawu` | Prière, invocation | SNK-LEX-1845 : bénédiction | Notions proches dans certains contextes, mais « invocation » et « bénédiction » ne sont pas automatiquement interchangeables. Garder la collision pour vérifier les constructions et les destinataires. |
| `duwanŋe` | Bénédiction | SNK-LEX-1849 : bénédiction, condoléances, félicitation | Correspondance lexicale forte. La définition existante est plus large ; préserver les contextes de condoléances et de félicitations plutôt que la réduire à « bénédiction ». |
| `salli / sallu` | Prière (pratique rituelle), les prières | SNK-LEX-4244 : prier / célébrer | Différence possible de catégorie grammaticale : nom d'acte rituel dans le document, verbes dans la glose existante. Vérifier les tons, les formes nominales et verbales, et les phrases d'exemple avant de regrouper. |
| `juma` | Grande mosquée du vendredi | SNK-LEX-2896 : grande mosquée, mosquée du vendredi / vendredi / nom propre féminin | Le sens institutionnel est déjà présent. Conserver aussi les sens « vendredi » et nom propre, sans les confondre avec le bâtiment. |
| `juura` | Prier un saint, rechercher son intercession | SNK-LEX-2918 : prier sur la tombe / prier à la tombe | Les gloses décrivent des pratiques apparentées mais pas nécessairement identiques. Ne pas remplacer « sur/à la tombe » par « intercession » sans exemples et validation. |
| `haraame` | Péché, interdit religieux | SNK-LEX-2554 : ce qui est interdit par la religion / enfant hors mariage / impossible, interdit | Le domaine religieux est déjà présent, mais l'entrée comporte des extensions de sens distinctes. Conserver la glose détaillée et documenter séparément l'emploi « péché » si les exemples le confirment. |

## Points de vigilance

- Les correspondances de `salle`, `duwanŋe` et `juma` ne justifient pas de dupliquer les entrées ; elles invitent surtout à préserver la pluralité des contextes.
- `duwaawu` et `juura` nécessitent des exemples complets pour distinguer invocation, bénédiction et intercession.
- `salli / sallu` exige une vérification morphosyntaxique : une glose verbale existante ne doit pas absorber automatiquement une forme nominale.
- `haraame` doit garder ses différents sens documentés ; le sens religieux ne permet pas de supprimer les autres emplois.
- Les variantes et diacritiques sont conservés tels qu'ils figurent dans les sources ; aucune normalisation ne doit effacer une distinction potentiellement pertinente.

## Décisions

1. Aucune entrée lexicale, catégorie, variante, validation ou association audio n'est modifiée.
2. Les entrées du document restent des candidates à vérifier et ne deviennent pas des attestations indépendantes.
3. Les rapprochements forts sont traités comme des liens de revue, pas comme une autorisation de fusion.
4. Les sens religieux, institutionnels et les éventuelles catégories nominales/verbales doivent être confirmés sur des phrases soninkées complètes par un référent compétent.

## Conclusion

Le bloc religieux présente surtout des recouvrements partiels et des différences de contexte ou de catégorie grammaticale. Le lexique existant contient déjà plusieurs sens proches ; le travail prioritaire est donc de documenter les usages et les constructions sans réduire les définitions ni fabriquer de nouvelles équivalences.
