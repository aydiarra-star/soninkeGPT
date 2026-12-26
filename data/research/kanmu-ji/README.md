# Zone de prévalidation — KANMU & JI

Cette zone conserve les données de recherche des groupes **KANMU — ciel, univers, temps, saisons et phénomènes atmosphériques** et **JI — eau, hydrologie et terres du fleuve**.

## Règle de sécurité

- Ces fichiers sont des données de recherche uniquement. Ils ne doivent être importés ni dans le lexique actif, ni dans le RAG conversationnel, ni dans les index de recherche de production.
- Aucun mot, variante, sens, exemple ou audio ne devient validé par sa simple présence ici.
- Ne pas fusionner des variantes sur la seule base d'une ressemblance graphique ou d'une traduction proche.
- Conserver les graphies des sources dans `source_form`. Une adaptation orthographique (notamment `ɲ → ñ`) doit être documentée dans un champ distinct et validée.
- Séparer les variétés dialectales (notamment Gajaaga/Bakel et Kingi) et conserver les tons quand la source les donne.
- Les exemples et traductions de sources divergentes restent distincts. Une divergence doit être enregistrée, pas arbitrée par supposition.
- Les audios validés ne doivent jamais être modifiés ou remplacés par ce processus.

## Statuts autorisés

| Statut | Signification | Production |
|---|---|---|
| `documentation_only` | Relevé documentaire importé, pas encore examiné | Interdit |
| `needs_linguistic_review` | Sens, forme, dialecte ou source à examiner | Interdit |
| `source_conflict` | Sources contradictoires à résoudre | Interdit |
| `owner_review_pending` | Dossier prêt pour décision du référent | Interdit |
| `approved_for_lexicon` | Validation explicite enregistrée avec preuve | Pas d'import automatique |
| `rejected` | Forme ou analyse rejetée, conservée pour traçabilité | Interdit |

Le seul statut pouvant ouvrir une demande d'intégration est `approved_for_lexicon`. Même dans ce cas, un transfert séparé, contrôlé et testé vers le lexique actif est nécessaire. Le script de test interdit toute activation implicite.

## Format du registre

Le registre JSON est `register.json`. Chaque entrée porte un identifiant stable, la forme exacte, la glose, la variété, les sources, les notes de divergence et le statut. Les champs `production_eligible` et `audio_merge_eligible` sont toujours `false` dans cette zone.

## Procédure de validation

1. Vérifier la source primaire et relever page/entrée, édition et variété.
2. Comparer les attestations sans normaliser les formes ni fusionner les sens.
3. Vérifier l'étymologie et les risques d'emprunt/interférence selon les critères du projet.
4. Confirmer la graphie de référence (orthographe sénégalaise `ñ`, `ŋ` lorsque l'adaptation est justifiée) tout en conservant la transcription source.
5. Obtenir une décision explicite du référent linguistique. Enregistrer qui/quoi/quand et le périmètre exact de la validation.
6. Si un mot ou sens est validé, ouvrir une modification séparée du lexique actif avec glosses françaises et anglaises vérifiées, provenance et tests de non-régression.
7. N'associer un audio qu'après validation audio humaine distincte. Ne jamais remplacer un fichier audio déjà validé.

## Tests

Exécuter `npm run test:research`. Ces tests contrôlent la structure et les garde-fous du registre ; ils ne constituent pas une validation linguistique.
 
## Dossier documentaire de référence

Le relevé consolidé est conservé dans [GROUPES-LEXICAUX-KANMU-JI](../../../docs/GROUPES-LEXICAUX-KANMU-JI.md). Ce lien est documentaire : il ne signifie pas que les entrées sont actives dans SoninkeGPT.
