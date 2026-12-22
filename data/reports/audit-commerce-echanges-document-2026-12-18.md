# Audit ciblé — commerce, échanges et mesures

Date : 2026-12-18  
Branche : `feat/mots-soninke-categories-2026-12-18`  
Base : bloc « Marché, commerce et mesures » du CSV des collisions documentaires.  
Nature : contrôle des rapprochements entre le document et le lexique existant ; aucune validation linguistique nouvelle.

## Comparaisons

| Forme | Glose du document | Glose lexicale rapprochée | Analyse prudente |
|---|---|---|---|
| `jula` | Commerçant, colporteur (pl. `julanu`) | SNK-LEX-2894 : commerçant, marchand | Recouvrement direct. Conserver le pluriel documentaire `julanu` comme donnée à vérifier, sans le transformer en règle productive générale. |
| `manankunme` | Fonds de commerce | SNK-LEX-3573 : trésor | Divergence de sens. Un fonds commercial peut être un ensemble de biens ou de ressources, mais « trésor » n'est pas une traduction équivalente. Ne pas fusionner. |
| `gaada` | Vendre, marchander ; commencer (forme en phrase : `gaaga` ; entrée documentaire tronquée après « ≠ gaada… ») | SNK-LEX-2257 : captive de case / servante | Collision à haut risque : le lexique rapproche une forme homographe d'un statut social, tandis que le document propose des emplois verbaux. Ne pas remplacer l'entrée existante ; vérifier la phrase complète, les tons et la distinction éventuelle `gaada/gaaga`. |
| `xobo` | Acheter ; vendre (à préciser) | SNK-LEX-0875 : acheter | Le sens « acheter » est déjà présent ; « vendre » est une extension non confirmée et potentiellement contradictoire du point de vue des rôles de transaction. Garder « vendre » en attente d'exemples avec vendeur, acheteur et objet. |
| `tuga` | Payer | SNK-LEX-4873 : payer, dédommager | Recouvrement fort. Préserver la nuance de dédommagement dans le lexique. |
| `paasi` | Prix du transport, prix du billet | SNK-LEX-4080 : prix de transport | Recouvrement fort ; le document précise le billet. Ne pas restreindre le sens général au seul transport de voyageurs sans contexte. |
| `tanbo` | Crédit, emprunt, dette | SNK-LEX-4651 : dette | Le document réunit trois notions liées mais non identiques. Vérifier si la forme couvre l'emprunt et le crédit, ou si elle désigne seulement la dette résultante. |
| `bereta` | Cotisation | SNK-LEX-0254 : cotiser ; cotisation | Correspondance nominale/verbale. Conserver la distinction entre nom de contribution et verbe « cotiser ». |
| `saafari` | Chercher fortune, voyager | SNK-LEX-4166 : voyager | Le lexique contient le déplacement, le document ajoute un objectif (« chercher fortune »). Garder cette intention comme nuance candidate, pas comme synonyme automatique. |
| `kafu` | Ajouter, additionner | SNK-LEX-2969 : réunir, ajouter, se réunir | Le lexique contient déjà des sens transitifs et réciproques. Vérifier les constructions pour distinguer additionner des personnes/objets et se réunir. |
| `gabe` | Beaucoup, nombreux | SNK-LEX-0917 : beaucoup | Recouvrement proche. « Nombreux » peut dépendre de l'accord ou du type de nom ; préserver les exemples s'ils existent. |

## Décisions

1. Aucune entrée lexicale n'est modifiée.
2. Les sens contradictoires ou non démontrés, en particulier `xobo` « vendre » et `gaada`, restent candidats à arbitrer.
3. Les pluriels et formes de phrase sont conservés sans extrapolation morphologique.
4. Les notions économiques voisines (crédit, emprunt, dette ; fonds de commerce, trésor) ne sont pas fusionnées sur la seule base de leur proximité conceptuelle.
5. Les entrées documentaires restent à vérifier auprès du référent avec des phrases contextualisées.

## Conclusion

Le bloc commercial présente des correspondances utiles, mais aussi deux alertes prioritaires : `gaada`, en collision avec une entrée sociale existante, et `xobo`, dont la glose « acheter ; vendre » demande une clarification des rôles. La priorité est de recueillir des exemples complets plutôt que d'ajouter des traductions à double sens au moteur.
