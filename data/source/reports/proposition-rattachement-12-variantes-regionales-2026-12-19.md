# Proposition de rattachement des 12 variantes confirmées au lexique actif

Date : 19 décembre 2026  
Branche : `chore/tri-lot-lexical-2026-12-18`

## Objet

Le référent a confirmé douze groupes de formes comme équivalents ou appartenant au même champ lexical, en demandant de préserver les graphies. Ce rapport relie ces formes aux fiches effectivement présentes dans le lexique actif. Il s'agit d'une proposition de rattachement documentaire, pas d'une autorisation de réécrire les fiches actives.

## Rapprochements et fiches actives

| Formes confirmées | Fiche(s) active(s) | Observation de traitement |
|---|---|---|
| `bundanne / bundanŋe` | `SNK-LEX-0605` (`bundanŋe`, arc) | Même sens confirmé ; conserver les deux graphies. |
| `xarallenme / xarallenma` | `SNK-LEX-5139` (`xarallenma`, étudiant, disciple) | Le référent confirme le sens général apprenti/élève ; la glose active devra être enrichie avec prudence, sans écraser « étudiant, disciple ». |
| `xaranne / xaranŋe` | `SNK-LEX-5143` (`xaranŋe`, lecture, étude, enseignement) | Même champ « étude/leçon » ; garder la glose active plus large et documenter la variante. |
| `xarannaana / xaranŋaana` | `SNK-LEX-5142` (`xaranŋaana`, celui qui apprend) | Même sens « étudiant » confirmé ; le référent situe xarannaana au Sénégal et xaranŋaana au Mali. |
| `gacce / gace` | `SNK-LEX-2282` (`gace`, honte, déshonneur, conscience mauvaise) | Même sens « honte » ; la fiche active contient des extensions sémantiques, à conserver. |
| `gaga / gage` | `SNK-LEX-0179` (`gage`, vendre) | Même sens « vendre » confirmé ; conserver la forme gaga fournie par le référent. |
| `xaña / xaɲa` | `SNK-LEX-5129` (`xaɲa`, chasser) | Même sens confirmé ; préserver ñ et ɲ selon les graphies données, sans normalisation automatique. |
| `jigijappe / jigijapa` | `SNK-LEX-2794` (`jigijapa`, bégayer) | Même verbe confirmé ; ne pas confondre avec `jigijape`, nom « fait de bégayer ». |
| `aaxi / waxi / waaxi` | `SNK-LEX-0873` (`waxi`, frère/sœur) et `SNK-LEX-4942` (`waaxi`, frère/parent proche) | Même sens général « frères et sœurs » confirmé ; conserver les deux nuances déjà présentes dans les fiches actives. |
| `yaxi / yaxu / yexi` | `SNK-LEX-5457` (`yaxu`, mariage/lien conjugal) et `SNK-LEX-0072` (`yexi`, marier) | Le référent confirme le même champ du mariage, pas une identité grammaticale stricte. Conserver nom et verbe distincts. |
| `jonke / jonko` | `SNK-LEX-2855` (`jonko`, prix/valeur) | Même sens confirmé ; conserver les deux graphies. |
| `hadama / Haadama` | `SNK-LEX-2528` (`Haadama`, Adam) | Même nom propre confirmé ; ne pas normaliser la longueur vocalique. |

## Règles d'intégration proposées

1. Ne supprimer aucune forme existante et ne remplacer aucune graphie par une autre.
2. Préserver les identifiants des fiches actives et les gloses déjà présentes.
3. Pour les groupes où le champ lexical est partagé mais la catégorie grammaticale diffère (`yaxi/yaxu/yexi`), conserver des fiches distinctes et documenter le lien, sans les déclarer synonymes stricts.
4. Pour les fiches à glose plus large (`xarallenma`, `xaranŋe`, `gace`, `waaxi`), ajouter uniquement les précisions explicitement confirmées, en gardant les sens antérieurs.
5. Conserver la provenance : données du référent pour les graphies et précisions nouvelles ; lexique actif pour les fiches existantes.
6. Toute modification du lexique actif fera l'objet d'une étape distincte après arbitrage du référent et validation des changements proposés.

## État des fichiers

- Le registre de triage relie désormais les douze groupes aux identifiants actifs précis.
- Le présent rapport ne modifie pas `data/source/lexique-soninke-fr-base.csv`.
- Aucune modification de `data/grammaire/soninke.yaml) ni des audios validés.
