# Audit complémentaire des sources lexicales — 22 décembre 2026

## Dictionnaire soninké.docx — extrait CSV (ba–c)

- Lignes lexicales analysées : **787**.
- Formes déjà couvertes par le lexique actif ou les registres candidats du projet : **758**.
- Lignes sans correspondance exacte de lemme : **29**, dont une ligne éditoriale « Note » exclue.
- Fiches conservées dans le nouveau registre de revue : **28**, soit **25 formes distinctes**.
- Parmi ces fiches : **11** avec une glose source exploitable et **17** sans glose française fournie.
- **9** des 28 fiches ont une forme variante déjà connue du projet. Elles restent candidates et ne sont pas fusionnées automatiquement.
- Les indices homonymiques du dictionnaire (par exemple bajo1/bajo2/bajo3) sont retirés du champ de recherche, mais conservés dans `source_lemma` et dans le texte source ; les sens restent des fiches distinctes sous la forme lexicale sans indice.

Les fiches sont stockées dans `data/candidates/dictionnaire-soninke-extrait-review-2026-12-22.csv` avec le statut `candidat_dictionnaire_a_verifier`. Les gloses absentes restent explicitement marquées `translation_missing=true`. La ligne baaga reprend « margouillat, lézard » depuis le texte source ; « baxan » est conservé comme forme variante, pas comme traduction française.

## Mots soninké.docx — collisions à arbitrer

- **293** collisions issues du document sont désormais conservées dans `data/candidates/document-collisions-review-2026-12-22.csv`.
- Chaque fiche garde la glose du document, la glose lexicale existante, l'identifiant de l'entrée existante, la catégorie, le niveau de risque et l'action recommandée.
- Statut applicatif : `candidat_document_a_arbitrer`.
- Aucune collision n'écrase le lexique existant et aucune glose n'est déclarée validée par ce simple import.

## Lexiques soninké.docx — extrait pronoms/verbes

- **194** entrées relues : 182 verbes et 12 pronoms.
- Les 182 formes verbales sont déjà représentées dans le lexique actif, même lorsque la source donne une glose plus courte ou un exemple différent.
- Les 12 pronoms sont déjà présents dans les fichiers de grammaire et l'index de récupération.
- Aucun doublon n'est ajouté.

## Règles de fusion

1. Les entrées candidates restent visibles dans « Nouveautés » avec un statut de revue.
2. Les entrées sans glose ne produisent jamais de traduction inventée.
3. Les homonymes et sens multiples restent séparés.
4. Les collisions restent consultables comme propositions à arbitrer, sans remplacer la glose active.
5. Les graphies et textes source sont conservés sans normalisation destructive.
