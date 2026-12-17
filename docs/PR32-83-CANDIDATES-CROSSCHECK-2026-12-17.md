# Contre-audit des 83 candidates lexicales et grammaticales de la PR #32

Date de l'audit : 2026-12-17

## Périmètre et méthode

Fichier source : `data/candidates/nouvelles-entrees-grammaticales-2026-10-24.csv` sur la branche `arena/87e218d1-soninkegpt` de la PR #32. Base de comparaison : `data/source/lexique-soninke-fr-base.csv` sur `main`.

Le fichier contient **83 lignes candidates**, pas seulement des mots isolés : pronoms, marqueurs, constructions, expressions, nombres, adverbes et verbes. La comparaison porte sur la forme principale et le champ `variantes` du lexique actuel. La normalisation neutralise casse, accents/tons et séparateurs, mais conserve explicitement `ñ` distinct de `n`. Une correspondance de forme n'est jamais considérée comme preuve d'identité de sens.

## Résultat quantitatif

- 31 lignes ont une clé correspondante dans la forme principale ou les variantes du lexique.
- 52 lignes n'ont pas de correspondance exacte normalisée : cela ne signifie pas qu'elles sont de nouveaux lemmes; plusieurs sont des constructions, variantes supposées ou formes à confirmer.
- Statuts d'origine : VARIANTE_DOCUMENTEE=7 ; A_CONFIRMER_PAR_LOCUTEUR=49 ; SOURCE_VERIFIEE=24 ; CONTRADICTOIRE_ENTRE_SOURCES=3.
- Répartition grammaticale : pronom_personnel=4 ; copule=3 ; marqueur_negation=2 ; marqueur_predicatif=2 ; construction_existentielle=1 ; postposition=2 ; verbe=14 ; verbe_statif=2 ; particule=3 ; nom=3 ; conjonction=9 ; demonstratif=1 ; adverbe=14 ; pronom_interrogatif=6 ; mot_interrogatif=1 ; quantificateur=1 ; construction_indefinie=1 ; marqueur_aspectuel=2 ; expression=10 ; nombre=2.

### Décisions d'audit

- FORME_DEJA_PRESENTE : 27
- NON_MATCH_EXACT_A_VALIDER : 47
- HOMOGRAPHE_EXISTANT_NE_PAS_DEDOUBLONNER : 1
- AUCUNE_CORRESPONDANCE_NY_DISTINCT : 1
- GROUPE_CANDIDAT_TONAL_A_ARBITRER : 2
- GROUPE_CANDIDAT_TONAL_CONFLIT : 2
- VARIANTE_DEJA_DOCUMENTEE : 3

## Points de vigilance identifiés

1. **Homographie de `ni`** : la forme du candidat grammatical `ni` est retrouvée dans le lexique comme variante de `niyi` (SNK-LEX-3901). Ce rapprochement ne justifie pas de fusionner le sens de copule « être » avec le sens lexical existant. Il faut créer/maintenir des acceptions distinctes si le référent confirme.
2. **`ñí` et `ni` ne doivent pas être confondus** : le caractère `ñ` est conservé distinct de `n` dans le présent audit. Une normalisation qui retire tous les diacritiques ferait une collision artificielle.
3. **Groupes tonals `qawa/qáwà` et `siri/sìrì`** : les paires se rapprochent après neutralisation des marques tonales. Elles ne constituent pas deux attestations indépendantes et ne doivent pas être fusionnées sans arbitrage sur la variété et le sens.
4. **Rapprochements non résolus** : `xenxe/qenqe`, `xumbene/kumbene`, `siki/sikko` sont signalés par les notes de la PR #32, mais la forme attendue n'a pas été retrouvée comme forme principale ou variante du lexique actuel. Il faut vérifier le contenu exact des champs et demander confirmation avant rattachement.
5. **Conflits sémantiques conservés** : `kati`, `guida`, `siri` portent des analyses ou traductions divergentes. Les lignes `CONTRADICTOIRE_ENTRE_SOURCES` restent bloquées pour toute promotion automatique.
6. **Sources externes non équivalentes** : une forme issue de Creissels (parler du Kingi), du livret de Dakar ou de cours mauritaniens ne prouve pas qu'elle appartient à la variété de référence du projet. Les statuts d'origine restent inchangés.


## Rapprochements prioritaires à vérifier (pas des fusions automatiques)

Le contrôle des formes proches dans le lexique a révélé plusieurs entrées qui méritent une vérification humaine parce que leur glose concorde. Elles sont ajoutées au CSV comme **suggestions de rapprochement**, distinctes des correspondances exactes :

| Candidate PR #32 | Entrée déjà dans le lexique | Glose actuelle | Décision prudente |
|---|---|---|---|
| `xenxe` | `qenqe` — SNK-LEX-0782 | dormir | Rapprochement déjà signalé dans la PR #32; confirmer l'alternance de forme. |
| `doke` | `dooke` — SNK-LEX-1710 | là-bas | Variante probable; faire confirmer la graphie. |
| `xumbene` | `kumbene` — SNK-LEX-1116 | demain | Variante probable; vérifier x/k. |
| `konpen` | `konpe` — SNK-LEX-3197 | case, chambre | Rapprochement probable; vérifier la segmentation et la graphie. |
| `fene` | `fane` — SNK-LEX-1938 | tôt, de bonne heure | Même glose; vérifier si variante de prononciation/graphie. |
| `filli` | `fillo` — SNK-LEX-0800 | deux | Même sens cardinal; vérifier la graphie. |
| `siki` | `sikko` — SNK-LEX-0696 | trois | Rapprochement déjà documenté; ne pas créer un doublon sans avis. |
| `yaawurii` | `yawuri` — SNK-LEX-5447 | réponse féminine à une salutation | Même fonction décrite; vérifier la variante et le contexte d'usage. |

Ces suggestions ne changent pas les comptes de correspondances exactes : elles sont des pistes à examiner, pas des validations. Le CSV distingue désormais les rapprochements exacts des rapprochements formels proposés.

## Conclusion opérationnelle

- Ne pas importer les 83 lignes en bloc dans le lexique de production.
- Ne pas traiter les 31 correspondances de forme comme 31 doublons sémantiques certains.
- Ne pas traiter les 52 absences de clé comme autant de nouveaux mots validés.
- Prioriser les formes attestées dans le corpus du locuteur, puis les validations référent; garder les constructions grammaticales dans les guides plutôt que dans le dictionnaire lexical.
- Conserver les références et les statuts contradictoires. Aucune entrée du lexique principal n'est modifiée par ce contre-audit.

Le détail ligne par ligne se trouve dans `data/candidates/pr32-83-candidates-crosscheck-2026-12-17.csv`.
