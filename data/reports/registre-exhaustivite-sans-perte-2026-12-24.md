# Registre d’exhaustivité du corpus SoninkeGPT — 2026-12-24

## Objet
Établir un contrôle non destructif avant toute intégration du corpus transmis par le référent. Ce rapport ne remplace aucune entrée du lexique et ne déclare aucune fusion de données.

## Sources GitHub contrôlées
- Lexique de référence : `data/source/lexique-soninke-fr-base.csv`
  - branche : `feat/mots-soninke-categories-2026-12-18`
  - blob SHA : `5ea75a98357238279cf9756ced0bc72695dd704a`
  - 6 055 lignes de données.
  - 525 lignes comportent une valeur dans le champ `variantes`.
  - Colonnes conservées : id, soninke, francais, categorie, source, statut, variantes, exemple_original, definition, definition_statut.
- Lot référent L57–L70 : `data/candidates/lot-l57-l70-2026-12-19.csv`
  - branche : `chore/tri-lot-lexical-2026-12-18`
  - blob SHA : `bc3bc97493f8ac87c785ee8a91e464410bb9ce03`
  - 138 lignes de données.
- Triage des 50 formes sans correspondance exacte :
  - `data/candidates/triage-50-formes-sans-correspondance-exacte-2026-12-19.csv`
  - blob SHA : `03faa94df014eb95b21d93b52418ea82f3195bbf`
  - 50 lignes de données.
- Lot du référent du 22 décembre :
  - `data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json`
  - blob SHA : `0a912d89057387017d8e096e954835b70857e201`
  - statut déclaré dans les métadonnées : `validated_by_corpus_owner`.
  - La validation du contenu linguistique ne signifie pas validation audio.

## Répartition actuelle du lexique
| Catégorie | Nombre |
|---|---:|
| nom | 2 818 |
| verbe | 1 582 |
| adjectif | 290 |
| nom_d_action | 182 |
| verbe_gerondif | 180 |
| expression | 74 |
| nombre_temps | 63 |
| expression_salutation | 42 |
| nom_objet | 40 |
| nom_agriculture | 36 |
| partie_du_corps | 31 |
| expression_proverbe | 29 |
| interjection | 29 |
| verbe, nom | 28 |
| expression_etat | 28 |
| nom_metier | 25 |
| nom_animal | 25 |
| expression_identite | 24 |
| nom_ecole | 26 |
| autres catégories | 430 |

Le total des catégories ci-dessus, y compris « autres catégories », est 6 055.

## Règles d’intégrité obligatoires
1. Ne jamais supprimer une graphie, une variante, un ton, un exemple, une définition ou une provenance au motif qu’une autre entrée lui ressemble.
2. Une correspondance orthographique n’est pas une preuve d’identité sémantique.
3. Les homographes et polysémies doivent rester distingués par des identifiants séparés lorsque les sens ou catégories diffèrent.
4. Conserver séparément les formes principales, variantes graphiques, variantes régionales, formes tonales, formes fléchies, dérivations et composés.
5. Conserver `ñ` et `ɲ` comme graphies traçables ; aucune normalisation ne doit écraser la forme source.
6. Les formes incertaines restent candidates avec un statut explicite (`a_verifier`, `sens_a_confirmer`, `variante_a_confirmer`, etc.).
7. Préserver les formulations originales des proverbes, devinettes et expressions, leurs traductions, explications et sources.
8. Ne pas modifier ni régénérer les audios validés ; ne pas marquer un audio comme validé sans écoute et confirmation explicites du référent.
9. Aucun changement de ce travail ne doit être fusionné dans `main` sans revue et tests verts.

## Collisions sémantiques à maintenir en revue
Les formes suivantes illustrent pourquoi un rapprochement automatique est interdit : `barama`, `texu`, `betu`, `boore`, `jakka`, `ti`, `xa`, `jaabe`, `yitte`, `tooxe`, `jinme`, `jaate`, `tanpi`, `banbu`, `bange`, `bagandi`, `buusu`, `toxo` et `toxono`.
Les distinctions détaillées du rapport de réconciliation doivent rester la référence de triage ; aucune fusion sémantique n’est autorisée sur la seule base de la forme.

## Limite de couverture
Le texte intégral de la très longue liste précédemment collée par le référent n’est pas disponible dans les données de travail actuellement récupérables. Le présent inventaire vérifie les sources déjà présentes dans GitHub, mais ne prétend pas avoir rapproché chaque élément de cette liste intégrale. La prochaine étape est d’obtenir ce texte source sous une forme exploitable, puis d’établir une ligne de registre par forme/sens/variante, avec identifiant stable et lien vers l’entrée d’origine.

## État des changements
- Les PR #87 et #88 ont été contrôlées : elles sont toujours ouvertes et en brouillon au moment du contrôle.
- Ce rapport est un ajout documentaire d’audit uniquement.
- Aucune entrée lexicale, aucun audio et aucune donnée de production n’ont été modifiés.
