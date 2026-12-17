# Audit de qualité et de provenance du corpus importé — 17 décembre 2026

## Résumé du contrôle

Contrôle exécuté sur les 781 lignes de `data/source/snk-engine-corpus-cc-by-4.0-2026-12-17.jsonl`, puis sur leur fusion avec les 573 exemples de `soninke-samples.jsonl`.

- 781/781 lignes ont un identifiant, les deux langues, le fichier source, l'URL source, l'identifiant de phrase, la licence CC BY 4.0 et l'attribution.
- 781/781 ont un statut de projet explicite.
- Contrôle des identifiants : 781 IDs uniques, 781 URLs qui correspondent au fichier source et à l'identifiant de phrase ; aucune ligne sans texte soninké/français, aucune licence différente et aucun caractère de remplacement Unicode.
- 134 lignes sont des textes du locuteur (`origin=locuteur`, `orthography=origine`).
- 600 lignes sont des exemples synthétiques générés par le moteur puis relus par le locuteur (`origin=moteur`, statut explicite `relue_par_le_locuteur; origine=moteur; phrase_synthetique`).
- 40 lignes sont des exercices grammaticaux (`project_status=corpus_valide; exercice_grammatical`). Leur champ `origin` et leur champ `orthography` sont vides dans la source ; ils ne sont pas reclassés artificiellement comme textes spontanés ou phrases moteur.
- 7 phrases du fichier `vocabulaire_01.jsonl` sont marquées `moteur; valide_par_le_locuteur_2026-10-29` et leur champ `level` indique `phrase`.
- 40 lignes n'ont pas de champ `orthography` renseigné ; 762 n'ont pas de champ `original_spelling`. Ces champs restent facultatifs selon les enregistrements source et ne sont pas reconstruits.
- Aucun doublon de paire Soninké–français n'a été détecté dans la fusion normalisée des 573 exemples locaux et des 781 exemples importés : 1 354 paires distinctes.

## Répartition par fichier source

| Fichier | Lignes | Textes du locuteur | Phrases moteur synthétiques relues | Exercices grammaticaux | Phrases validées (vocabulaire_01) | Orthographe d'origine | Orthographe projet |
|---|---:|---:|---:|---:|---:|---:|
| `corpus/valide/serie_02.jsonl` | 21 | 0 | 0 | 21 | 0 | 0 | 0 |
| `corpus/valide/serie_03.jsonl` | 19 | 0 | 0 | 19 | 0 | 0 | 0 |
| `corpus/valide/texte_journee.jsonl` | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| `corpus/valide/texte_marche.jsonl` | 26 | 26 | 0 | 0 | 0 | 26 | 0 |
| `corpus/valide/texte_pluies.jsonl` | 27 | 27 | 0 | 0 | 0 | 27 | 0 |
| `corpus/valide/texte_repas.jsonl` | 22 | 22 | 0 | 0 | 0 | 22 | 0 |
| `corpus/valide/texte_travail.jsonl` | 24 | 24 | 0 | 0 | 0 | 24 | 0 |
| `corpus/valide/texte_village.jsonl` | 27 | 27 | 0 | 0 | 0 | 27 | 0 |
| `corpus/valide/validation_01.jsonl` | 200 | 0 | 200 | 0 | 0 | 0 | 200 |
| `corpus/valide/validation_02.jsonl` | 200 | 0 | 200 | 0 | 0 | 0 | 200 |
| `corpus/valide/validation_03.jsonl` | 200 | 0 | 200 | 0 | 0 | 0 | 200 |
| `corpus/valide/vocabulaire_01.jsonl` | 7 | 0 | 0 | 0 | 7 | 0 | 7 |
| **Total** | **781** | **134** | **600** | **40** | **7** | **134** | **607** |

Les 7 phrases du fichier `vocabulaire_01.jsonl` sont des exemples issus du moteur validés par le locuteur ; elles ne sont pas comptées comme textes spontanés ni comme lemmes isolés.

## Contrôle des répétitions

Deux formes Soninké sont répétées à l'identique dans plusieurs lignes, mais elles ne sont pas des doublons de paires :
- `anke n'ti rini wuru` apparaît avec deux traductions françaises différentes, l'une dans la série grammaticale et l'autre dans une phrase synthétique relue. Les deux identifiants source sont conservés.
- `xa baano` apparaît avec deux traductions différentes correspondant à deux personnes/temps (« ressemblez » et « vous avez ressemblé »). Les deux identifiants sont conservés.

Le moteur dédoublonne les paires par clé Soninké + français normalisée, et non par forme Soninké seule. C'est nécessaire pour ne pas supprimer des exemples où la même séquence soninkée reçoit des traductions/contextes différents.

## Décisions de qualité

1. **Ne pas supprimer les 40 exercices grammaticaux** sous prétexte que leurs champs `origin` et `orthography` sont vides : leur statut source indique clairement leur nature.
2. **Ne pas présenter les 600 phrases moteur comme spontanées** : le statut « phrase synthétique relue par le locuteur » doit rester visible.
3. **Ne pas remplir les métadonnées manquantes par inférence** : la provenance source prime sur une complétion supposée.
4. **Conserver les identifiants source distincts** quand une forme apparaît dans plusieurs contextes ou traductions.
5. Le test automatisé contrôle désormais les effectifs de chaque catégorie, l'unicité des paires normalisées et la conservation des deux exemples homographes distincts.

## Portée

Cet audit vérifie la traçabilité et la cohérence structurelle du lot importé. Il ne valide pas individuellement chaque traduction ni chaque analyse grammaticale. Les validations linguistiques restent soumises au référent.
