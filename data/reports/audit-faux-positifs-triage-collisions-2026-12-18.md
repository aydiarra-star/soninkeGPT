# Audit ciblé — faux positifs de classement du triage des collisions

Date : 2026-12-18  
Branche : `feat/mots-soninke-categories-2026-12-18`  
Source contrôlée : `data/reports/triage-collisions-mots-document-2026-12-18.csv`, comparée aux gloses des lignes correspondantes du lexique source.  
Périmètre : vérifier si la classe `repere_temporel_ou_calendrier` décrit réellement la collision observée. Cet audit ne valide aucune traduction et ne modifie aucune entrée lexicale.

## Cas de classement manifestement inadéquat

| Forme | Glose du document | Glose existante | Classe attribuée | Constat |
|---|---|---|---|---|
| `ka` | Patrilignage / maison | maison (SNK-LEX-0868) | `repere_temporel_ou_calendrier` | La collision porte sur un nom de maison / organisation familiale, pas sur un repère temporel. Les gloses sont proches, mais la nuance « patrilignage » reste à documenter. |
| `kitte / kitti` | Main, bras | main (SNK-LEX-0756) | `repere_temporel_ou_calendrier` | Collision anatomique et variante de forme ; la classe temporelle ne décrit pas le sujet. La relation exacte entre « main » et « bras » reste à examiner. |
| `fateeye / fatande / fateye` | Moisson (séparer l'épi de la tige) | moisson, séparation (SNK-LEX-2006) | `repere_temporel_ou_calendrier` | Collision liée à une activité agricole / un processus ; le classement temporel est inadapté, même si la séparation peut être décrite comme une étape de récolte. |

## Cas à ne pas reclasser automatiquement

| Forme | Glose du document | Glose existante | Pourquoi conserver l'incertitude |
|---|---|---|---|
| `kiye` | Soleil ; jour | soleil (SNK-LEX-0762) | Le lien avec le cycle journalier est plausible dans le document lui-même ; la classe temporelle n'est pas manifestement erronée. |
| `sooma / janwuyenxaso` | Janvier | fils aîné (SNK-LEX-4479) | La divergence peut relever d'une homonymie, d'une variante ou d'un problème d'alignement ; aucune conclusion n'est possible sur la seule graphie. |
| `wura` | Septembre | parcourir (SNK-LEX-5040) | La divergence est forte, mais la présence du terme dans une série de mois ne prouve pas l'identité lexicale. Garder comme collision à arbitrer. |
| `xaso` | Mois (lunaire) / lune | vieillir (SNK-LEX-0122) | Le rapprochement temporel vient de la glose documentaire, mais le lexique actuel donne un verbe ; ne pas fusionner sans exemples et validation. |
| `sunke / sunka` | Le soir (après le coucher du soleil) | passer la soirée, veiller / courtiser une femme (SNK-LEX-4550) | Une proximité temporelle existe, mais l'entrée existante est verbale et comporte plusieurs sens ; le rapport ne tranche ni la catégorie ni la relation. |

## Décisions de traitement

1. Les trois cas manifestes (`ka`, `kitte / kitti`, `fateeye / fatande / fateye`) doivent être relus comme erreurs de classement heuristique, pas comme erreurs du lexique.
2. Les cinq cas incertains restent des collisions à examiner individuellement ; aucune correction de classe ne doit servir de preuve linguistique.
3. Ne pas modifier le lexique source, les variantes, les statuts, les entrées fournies par référent ou les exemples sur la base de cet audit.
4. Le triage actuel reste une aide de priorisation textuelle, pas une classification linguistique attestée. Les classes et actions recommandées doivent être interprétées avec les gloses et les catégories documentaires.

## Conclusion

L'examen ciblé identifie trois faux positifs clairs dans la classe `repere_temporel_ou_calendrier` et cinq cas qui exigent un arbitrage individuel. Il ne justifie aucune fusion ni aucune nouvelle traduction. Une prochaine évolution du triage devrait éviter de déduire une classe à partir d'une simple présence de mots temporels ou d'une catégorie de section, et conserver une classe neutre lorsque le contexte est insuffisant.
