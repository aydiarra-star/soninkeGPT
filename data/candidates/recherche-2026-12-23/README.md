# Lots candidats de la recherche du 23 décembre 2026

Aucune entrée n'est validée. L'application ne charge pas ce dossier.

- `transcriptions/` : relevés des sources, avec page ou identifiant. Première ligne : source et licence.
- `lots/` : entrées candidates, une par ligne (JSONL). Identifiants `RECH23-<lot>-<numéro>`.
- `comparaison/` : résultat de la comparaison avec le lexique.
- `manifeste.json` : nombre d'entrées, sources et empreintes.

Ne modifiez pas `lots/` à la main : corrigez la transcription ou le script, puis lancez `python3 scripts/construire_lots_recherche_2026_12_23.py`.

**Pas de CSV ici** : `scripts/generate_voice.py` lit tout CSV placé sous `data/`, et `voice-memory.yml` démarre quand un CSV de `data/candidates/` change sur `main`.

Rapports : [`docs/recherche-2026-12-23/`](../../../docs/recherche-2026-12-23/research-summary.md).
