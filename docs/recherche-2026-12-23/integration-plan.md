# Plan d'intégration

Rien n'est intégré. Les lots sont isolés dans `data/candidates/recherche-2026-12-23/` et l'application ne les charge pas.

## Un point technique à connaître

Les lots sont en JSONL, pas en CSV, pour deux raisons :

- `scripts/generate_voice.py` prend pour vocabulaire **tout CSV placé sous `data/`** ;
- `voice-memory.yml` démarre dès qu'un CSV de `data/candidates/` change sur `main`.

Avec des CSV, la fusion de cette PR aurait lancé le workflow vocal et ajouté des formes non validées à la liste des mots sans audio. Un test empêche d'en déposer dans ce dossier.

## Correspondance avec la structure proposée

| Structure demandée | Place actuelle |
|---|---|
| lexical_entries | Lots A1, A2, A3 |
| expressions | Lots B1, B2, B3 |
| proverbs | Lot C |
| riddles | Lot D |
| dialogues | Lot E |
| stories | Lot F |
| grammatical_rules | Lot G |
| regional_variants | Lot H |
| audio_records | Lot I, vide |
| linguistic_sources | `data/source/registre-provenance-licences.csv`, 14 sources ajoutées |
| validation_records | Champ `validation_status` ; décisions à consigner dans un fichier séparé |

Je n'ai pas créé ces tables dans l'application : elle ne saurait pas les lire, et elles doubleraient l'existant.

## Étapes après validation

1. Le référent rend ses décisions entrée par entrée, par identifiant `RECH23-…`.
2. Une PR par lot validé, avec source et licence dans chaque fiche.
3. Les mots validés (A) entrent dans le lexique avec de nouveaux identifiants `SNK-LEX`, sans toucher aux fiches existantes. **La fusion lancera alors `voice-memory.yml`**, qui surveille aussi le lexique.
4. Les homonymes, comme *yaage* « miel » et « honte », restent deux fiches.
5. Les phrases validées (B) peuvent rejoindre `soninke-samples.jsonl`, qui a déjà les champs source, licence et attribution.
6. Les dialogues et les contes demandent un développement dans `app.js`, à décider à part.
7. L'attribution CC BY doit rester consultable, même si l'application n'affiche pas les sources dans ses réponses.

## Ne pas intégrer en l'état

- Lots C et D : accord de SIL Mali nécessaire pour les devinettes, origine à établir pour les proverbes.
- *hañakammogo* (lot A2) : CC BY-SA, partage à l'identique à accepter ou refuser.
- Lot G : observations de 1887, utiles pour comparer, pas pour enseigner.

## Retour arrière

Supprimer le dossier de recherche, ces documents, les deux scripts, les deux tests et les 14 lignes du registre suffit. Aucune autre donnée n'est touchée.
