# File de validation prioritaire — candidates PR #32

Date : 2026-12-17

Cette file isole les candidates **absentes du lexique courant sous forme principale/variante exacte**, mais retrouvées dans le corpus CC BY 4.0 de 781 phrases. Elle ne constitue pas une liste d'entrées validées.

## Taille et méthode

- 31 candidates sans clé exacte dans le lexique ont au moins une occurrence dans le corpus.
- 20 ont une occurrence orthographique exacte (diacritiques conservés).
- 11 sont rapprochées uniquement après neutralisation des diacritiques.
- Le nombre d'occurrences mesure une présence de forme dans un corpus, pas le nombre de locuteurs indépendants ni une validation sémantique.

## Ordre de relecture recommandé

### Priorité 0 — arbitrages qui peuvent créer des erreurs si on automatise

| Forme | Occurrences exactes / normalisées | Motif |
|---|---:|---|
| `ni ya` | 67 / 67 | Analyser `ni` et `ya` séparément ; le projet documente déjà `ni` comme auxiliaire dans une construction passée. |
| `me` | 53 / 57 | Distinguer particule réciproque, pronom et homographes en contexte. |
| `siri` / `sìrì` | 4 / 4 (pour siri), 0 / 4 (pour sìrì) | Tons absents de l'orthographe courante ; aucune contradiction certaine. |
| `guida` | 3 / 3 | Traductions « frère » et « sœur » selon les phrases ; arbitrage sémantique. |
| `qawa` / `qáwà` | 1 / 1 (qawa), 0 / 1 (qáwà) | Une seule occurrence non tonalisée ; contour tonal non établi. |
| `ra` | 1 / 1 | N'apparaît que dans `nké ra nti watia` ; analyser la séquence complète. |
| `minna` | 1 / 1 | Rapprocher de `mina`, déjà répertorié comme interrogatif « où ? » dans le registre du projet. |

### Priorité 1 — candidats bien présents à vérifier pour intégration

| Forme | Occurrences exactes | Sens candidat | Action |
|---|---:|---|---|
| `watia` | 52 | maintenant, en ce moment | Vérifier variété, puis rattacher/ajouter sans doublon. |
| `n'ti` | 49 | auxiliaire négatif | Conserver l'analyse auxiliaire `ti` confirmée par les notes du projet ; vérifier les formes de surface. |
| `ado` | 9 | et | Vérifier segmentation et emploi coordonnant. |
| `n'ga` | 4 | quand/lorsque | Vérifier les contextes et la portée. |

### Priorité 2 — variantes et candidats à deuxième attestation

- `kempale` (8 après normalisation ; corpus `kémpalé`)
- `lele` (6 après normalisation ; corpus `lélé`)
- `fene` (4 après normalisation ; lexique `fane`, sens « tôt »)
- `xumbene` (3 après normalisation ; corpus `xumbéné`, lexique `kumbene`
- `mane` (3 après normalisation ; corpus `mané`)
- `xenxe` (2 exactes ; lexique `qenqe`,  « dormir »)
- `n'gana` (2 exactes ; conditionnel « si »)
- `siki` (2 exactes ; lexique `sikko`,  « trois »)
- `yogo` (2 exactes ; « un certain/quelque »)
- `filli` (1 exacte ; lexique `fillo`,  « deux »)

### Priorité 3 — recueillir des exemples supplémentaires

`soxu`, `kudu`, `yampimaxa`, `dinan-ti`, `taxalema`, `mane-ni`, `sere su`, `terene`.

## Règles d'intégration

1. Ne pas créer une entrée lexicale pour une forme déjà présente sous variante ou sous une forme proche sans arbitrage.
2. Ne pas convertir automatiquement une occurrence corpus en glose validée.
3. Ne pas supprimer les accents du lexique de référence pour compter les occurrences : les diacritiques peuvent porter une information phonologique/orthographique.
4. Garder les statuts contradictoires ou « à confirmer » ; les faire passer en validation locuteur avant la production.
5. Pour les mots grammaticaux, valider une phrase minimale positive et négative, plusieurs personnes, et au moins un contexte contrastif.

Le détail complet des candidats, statuts, compteurs et IDs d'exemples est dans `data/candidates/pr32-priority-validation-queue-2026-12-17.csv`.
