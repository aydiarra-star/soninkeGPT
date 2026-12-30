# Audit des alternatives et ambiguïtés du livret d'expressions

Date : 2026-12-18

## Problème observé

Le moteur regroupait les résultats du livret uniquement par forme soninké et fusionnait les gloses françaises dans une chaîne unique. L'affichage qualifiait ensuite systématiquement les champs `alt` de « variantes », alors que plusieurs notes décrivent des emplois contextuels ou des formes dont l'équivalence n'est pas établie.

Cette présentation pouvait faire croire à une synonymie ou à une interchangeabilité que les données ne démontrent pas.

## Correction technique appliquée

- Le regroupement des résultats de `lookupPhrasebook` utilise désormais le couple forme soninké + glose française. Deux sens français distincts restent donc deux résultats, même si la forme soninké est identique.
- L'interface réserve le libellé « variante explicitement signalée » aux entrées dont la note contient explicitement le terme « variante ».
- Les autres éléments du champ `alt` sont présentés comme « formes associées à distinguer (équivalence non établie) ».
- Pour une recherche qui renvoie plusieurs correspondances du livret, le titre annonce des « emplois à distinguer ».
- Aucune traduction, forme, note source, entrée lexicale ou statut linguistique n'a été modifié. Aucun arbitrage linguistique n'a été inventé.

## Cas couverts par les tests

| Cas | Traitement prudent |
|---|---|
| `père` / `haabe` avec `baaba`, `faba` | Formes associées à distinguer ; aucune interchangeabilité affirmée |
| `papa` / `baaba` avec `haabe`, `faba` | Formes associées à distinguer |
| `aller` / `partir` avec `daga` | Deux gloses séparées dans les résultats, pas une traduction fusionnée |
| `manger` / `yige` avec `yiga` | Formes associées à distinguer ; variante non validée |
| `ça va` / `tu vas bien` | Les formes associées restent distinctes, sans équivalence générale ajoutée |
| `bonjour`, `salut`, `comment vas-tu` | Les formes du champ `alt` ne sont pas automatiquement qualifiées de synonymes |
| `merci` / `nawari`, `nawaari` | Le libellé « variante explicitement signalée » est conservé car la note source le dit explicitement |
| `comment allez-vous` / `qa moxo` | Reste exclu des correspondances affirmatives tant que la source externe n'est pas confirmée |

## Limites et suite

Cet audit est un contrôle de fidélité des données et de présentation, pas une validation linguistique. Les distinctions entre sens, registres, personnes, nombres et variantes régionales doivent être confirmées par le référent. Les notes du livret restent la source de prudence ; aucune forme candidate documentaire n'est promue.

Les tests de non-régression ont été ajoutés dans `tests/voice.test.cjs`. Leur exécution sur le nouveau HEAD reste à confirmer par GitHub Actions ; aucun résultat vert n'est revendiqué dans ce rapport.
