# Inventaire anglais — sources lexicales soninké

> Rapport interne généré par `scripts/audit_english_lexicon_coverage.py`.
> Aucune traduction n'est créée, validée ni publiée par cet audit.
> Les sources et licences ne doivent pas être affichées dans l'interface publique.

## Règle de vérification

Une traduction anglaise n'est *vérifiée* que si `data/translation/english-review-status.json`
contient une fiche avec `status: verified`, `review_method: human`, un réviseur nommé,
une date ISO valide et une identité lexicale identique (soninké, français, variantes, anglais).
Un statut lexical comme `valide_par_referent_linguistique` ne vaut **jamais** validation anglaise.

## Synthèse

| Mesure | Valeur |
| --- | --- |
| Fichiers structurés inventoriés | 70 |
| Lignes du lexique actif | 5703 |
| Fichiers supplémentaires (CSV/JSON/JSONL) | 69 |
| Enregistrements lexicaux supplémentaires | 21619 |
| Traductions anglaises présentes (toutes sources) | 8 |
| Traductions anglaises vérifiées par un humain | 0 |
| Valeurs anglaises qui sont en réalité des statuts | 0 |
| Enregistrements sans traduction anglaise (total) | 27314 |
| dont sources lexicales | 25738 |
| dont rapports internes (hors périmètre anglais) | 1576 |
| Fichiers sans colonne française | 22 |
| Lignes dans la file de révision | 5709 |

### Lexique actif

- lignes : 5703
- anglais présent : 2
- anglais vérifié : 0
- anglais manquant : 5701
- motifs : {"missing_english": 5701, "human_review_record_missing": 2}

## Fichiers

| Fichier | Format | Enregistrements | Glose FR | Anglais présent | Anglais vérifié | Anglais manquant | Statuts en colonne anglaise |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `data/candidates/attestations-referent-2026-12-24.csv` | csv | 1 | 1 | 0 | 0 | 1 | 0 |
| `data/candidates/definitions-verbes-2026-10-24.csv` | csv | 182 | 182 | 3 | 0 | 179 | 0 |
| `data/candidates/dictionnaire-b-f-extraction-2026-10-24.csv` | csv | 132 | 132 | 0 | 0 | 132 | 0 |
| `data/candidates/dictionnaire-d-f-extraction-2026-10-25.csv` | csv | 967 | 884 | 0 | 0 | 967 | 0 |
| `data/candidates/dictionnaire-d-f-nettoyes-2026-10-25.csv` | csv | 768 | 768 | 0 | 0 | 768 | 0 |
| `data/candidates/dictionnaire-d-f-nouveaux-2026-10-25.csv` | csv | 769 | 769 | 0 | 0 | 769 | 0 |
| `data/candidates/dictionnaire-g-k-importable-verifie-2026-10-25.csv` | csv | 1077 | 1077 | 0 | 0 | 1077 | 0 |
| `data/candidates/dictionnaire-l-y-expressions-importables-2026-10-25.csv` | csv | 588 | 588 | 0 | 0 | 588 | 0 |
| `data/candidates/dictionnaire-l-y-mots-importables-2026-10-25.csv` | csv | 2304 | 2304 | 0 | 0 | 2304 | 0 |
| `data/candidates/dictionnaire-l-y-mots-traductions-integration-2026-10-25.csv` | csv | 2242 | 2242 | 0 | 0 | 2242 | 0 |
| `data/candidates/document-2026-12-18.csv` | csv | 489 | 489 | 0 | 0 | 489 | 0 |
| `data/candidates/elicitation-intake-template-2026-12-24.csv` | csv | 0 | 0 | 0 | 0 | 0 | 0 |
| `data/candidates/english-soninke-review-queue.csv` | csv | 3 | 3 | 3 | 0 | 0 | 0 |
| `data/candidates/external-lexicon-candidates.csv` | csv | 9 | 9 | 0 | 0 | 9 | 0 |
| `data/candidates/lexical-registry-schema-2026-12-24.json` | json | 0 | 0 | 0 | 0 | 0 | 0 |
| `data/candidates/lexical-registry-template-2026-12-24.csv` | csv | 0 | 0 | 0 | 0 | 0 | 0 |
| `data/candidates/lot-audio-suivant-100-2026-10-24.csv` | csv | 20 | 16 | 0 | 0 | 20 | 0 |
| `data/candidates/lot-l57-l70-2026-12-19.csv` | csv | 138 | 138 | 0 | 0 | 138 | 0 |
| `data/candidates/lot-referent-2026-12-18.csv` | csv | 69 | 69 | 0 | 0 | 69 | 0 |
| `data/candidates/quarantaine-import-document-2026-12-18.csv` | csv | 485 | 485 | 0 | 0 | 485 | 0 |
| `data/candidates/triage-50-formes-sans-correspondance-exacte-2026-12-19.csv` | csv | 50 | 50 | 0 | 0 | 50 | 0 |
| `data/source/audio-batch-100-2026-10-25.csv` | csv | 100 | 100 | 0 | 0 | 100 | 0 |
| `data/source/audio-batch-100-validation-2026-10-25.csv` | csv | 100 | 100 | 0 | 0 | 100 | 0 |
| `data/source/audio-batch-100-validation-2026-10-26.csv` | csv | 199 | 0 | 0 | 0 | 199 | 0 |
| `data/source/audio-enrichment-queue-l57-l70-2026-12-19.csv` | csv | 134 | 134 | 0 | 0 | 134 | 0 |
| `data/source/audio-indexed-files-audit-l57-l70-2026-12-19.csv` | csv | 32 | 32 | 0 | 0 | 32 | 0 |
| `data/source/audio-lot-22-validated-queue.csv` | csv | 200 | 200 | 0 | 0 | 200 | 0 |
| `data/source/audio-lot-23-single-audio-queue.csv` | csv | 1 | 1 | 0 | 0 | 1 | 0 |
| `data/source/audio-queue-mots-document-2026-12-18.csv` | csv | 489 | 489 | 0 | 0 | 489 | 0 |
| `data/source/audio-recording-batch-01-l57-l70.csv` | csv | 20 | 20 | 0 | 0 | 20 | 0 |
| `data/source/audio-recording-batch-02-l57-l70.csv` | csv | 20 | 20 | 0 | 0 | 20 | 0 |
| `data/source/audio-retry-queue-next-100.csv` | csv | 1 | 1 | 0 | 0 | 1 | 0 |
| `data/source/cultural-audio-human-validation-2026-12-22.json` | json | 0 | 0 | 0 | 0 | 0 | 0 |
| `data/source/cultural-audio-review-queue-2026-12-22.json` | json | 41 | 39 | 0 | 0 | 41 | 0 |
| `data/source/definitions-formes-derivees.csv` | csv | 362 | 362 | 0 | 0 | 362 | 0 |
| `data/source/definitions-redigees.csv` | csv | 1080 | 1080 | 0 | 0 | 1080 | 0 |
| `data/source/euro-counting-candidates.csv` | csv | 1131 | 0 | 0 | 0 | 1131 | 0 |
| `data/source/gambian-dalasi-counting-candidates.csv` | csv | 1119 | 0 | 0 | 0 | 1119 | 0 |
| `data/source/head-face-audio-recording-queue.csv` | csv | 20 | 20 | 0 | 0 | 20 | 0 |
| `data/source/head-face-tts-wordlist.csv` | csv | 20 | 20 | 0 | 0 | 20 | 0 |
| `data/source/lexique-homonymes-valides-2026-10-25.csv` | csv | 380 | 380 | 0 | 0 | 380 | 0 |
| `data/source/lexique-l-y-valide-par-referent-2026-10-25.csv` | csv | 82 | 82 | 0 | 0 | 82 | 0 |
| `data/source/liste-lexicale-validee-2026-10-25.csv` | csv | 80 | 80 | 0 | 0 | 80 | 0 |
| `data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json` | json | 395 | 393 | 0 | 0 | 395 | 0 |
| `data/source/manifest-577-review.csv` | csv | 577 | 0 | 0 | 0 | 577 | 0 |
| `data/source/mauritanian-ouguiya-counting-candidates.csv` | csv | 1024 | 0 | 0 | 0 | 1024 | 0 |
| `data/source/monetary-audio-elicitation-batch-001.csv` | csv | 100 | 0 | 0 | 0 | 100 | 0 |
| `data/source/monetary-counting-review.csv` | csv | 49 | 0 | 0 | 0 | 49 | 0 |
| `data/source/monetary-elicitation-questionnaire.csv` | csv | 154 | 0 | 0 | 0 | 154 | 0 |
| `data/source/numeration-audio-queue.csv` | csv | 19 | 19 | 0 | 0 | 19 | 0 |
| `data/source/numeration-cardinale-candidates.csv` | csv | 19 | 19 | 0 | 0 | 19 | 0 |
| `data/source/paradigmes-etre-avoir.csv` | csv | 64 | 64 | 0 | 0 | 64 | 0 |
| `data/source/pronoms-personnels-valides-2026-10-25.csv` | csv | 6 | 6 | 0 | 0 | 6 | 0 |
| `data/source/registre-provenance-licences.csv` | csv | 5 | 0 | 0 | 0 | 5 | 0 |
| `data/source/reports/candidats-prioritaires-validation-soninke.csv` | csv | 60 | 0 | 0 | 0 | 60 | 0 |
| `data/source/reports/comparaison-lexiques-document-2026-10-25.csv` | csv | 195 | 195 | 0 | 0 | 195 | 0 |
| `data/source/reports/controle-renvois-dictionnaire-soninke-2026-10-21.csv` | csv | 236 | 0 | 0 | 0 | 236 | 0 |
| `data/source/reports/fiche-validation-referent-soninke-04.csv` | csv | 55 | 0 | 0 | 0 | 55 | 0 |
| `data/source/reports/fiche-validation-referent-soninke.csv` | csv | 71 | 0 | 0 | 0 | 71 | 0 |
| `data/source/reports/lot-validation-prioritaire-soninke-04.csv` | csv | 55 | 0 | 0 | 0 | 55 | 0 |
| `data/source/reports/lot-validation-prioritaire-soninke.csv` | csv | 71 | 0 | 0 | 0 | 71 | 0 |
| `data/source/reports/recherche-dictionnaire-17-mots-2026-10-23.csv` | csv | 17 | 10 | 0 | 0 | 17 | 0 |
| `data/source/reports/revue-enrichissement-dictionnaire-soninke.csv` | csv | 787 | 0 | 0 | 0 | 787 | 0 |
| `data/source/reports/validation-lot-omnivoice-2026-10-23.csv` | csv | 20 | 0 | 0 | 0 | 20 | 0 |
| `data/source/reports/validation-traductions-referent-2026-10.csv` | csv | 9 | 8 | 0 | 0 | 9 | 0 |
| `data/source/soninke-samples.jsonl` | jsonl | 573 | 573 | 0 | 0 | 573 | 0 |
| `data/source/traductions-17-formes-audio-2026-10-25.csv` | csv | 17 | 17 | 0 | 0 | 17 | 0 |
| `data/source/us-dollar-counting-candidates.csv` | csv | 1131 | 0 | 0 | 0 | 1131 | 0 |
| `data/source/variantes-regionales-validees-2026-12-19.csv` | csv | 6 | 6 | 0 | 0 | 6 | 0 |

## Colonnes de statut à ne pas confondre avec une revue anglaise

| Fichier | Colonne | Valeurs de statut | Exemples |
| --- | --- | --- | --- |
| `data/candidates/definitions-verbes-2026-10-24.csv` | `statut_lexique` | 182 | `fourni_par_referent`, `fourni_par_referent;candidat_dictionnaire_a_verifier`, `fourni_par_referent;valide_par_referent` |
| `data/candidates/english-soninke-review-queue.csv` | `review_status` | 3 | `non_retenu_par_referent`, `valide_par_referent_linguistique` |
| `data/candidates/english-soninke-review-queue.csv` | `source_status` | 3 | `candidate_dictionnaire_a_verifier`, `valide_par_referent_linguistique` |
| `data/candidates/lot-audio-suivant-100-2026-10-24.csv` | `validation_status` | 20 | `a_verifier`, `fourni_par_referent`, `refuse`, `valide_par_referent` |
| `data/candidates/lot-l57-l70-2026-12-19.csv` | `validation_status` | 138 | `valide_par_referent` |
| `data/candidates/triage-50-formes-sans-correspondance-exacte-2026-12-19.csv` | `validation_status` | 50 | `valide_par_referent` |
| `data/source/audio-batch-100-2026-10-25.csv` | `pronunciation_validation` | 99 | `validee_par_referent_linguistique` |
| `data/source/audio-batch-100-validation-2026-10-25.csv` | `pronunciation_validation` | 99 | `validee_par_referent_linguistique` |
| `data/source/audio-enrichment-queue-l57-l70-2026-12-19.csv` | `pronunciation_validation` | 27 | `validee_par_referent`, `validee_par_referent_linguistique` |
| `data/source/audio-enrichment-queue-l57-l70-2026-12-19.csv` | `validation_status` | 134 | `valide_par_referent` |
| `data/source/audio-indexed-files-audit-l57-l70-2026-12-19.csv` | `pronunciation_validation` | 27 | `validee_par_referent`, `validee_par_referent_linguistique` |
| `data/source/audio-lot-22-validated-queue.csv` | `validation_status` | 200 | `valide_par_referent_linguistique` |
| `data/source/audio-lot-23-single-audio-queue.csv` | `validation_status` | 1 | `valide_par_referent_linguistique` |
| `data/source/audio-retry-queue-next-100.csv` | `statut` | 1 | `valide_par_referent_linguistique` |
| `data/source/lexique-homonymes-valides-2026-10-25.csv` | `statut` | 380 | `valide_par_referent_linguistique` |
| `data/source/lexique-l-y-valide-par-referent-2026-10-25.csv` | `statut` | 82 | `valide_par_referent_linguistique` |
| `data/source/liste-lexicale-validee-2026-10-25.csv` | `statut` | 80 | `valide_par_referent_linguistique` |
| `data/source/manifest-577-review.csv` | `human_pronunciation_validation` | 576 | `validee_100_par_referent` |
| `data/source/pronoms-personnels-valides-2026-10-25.csv` | `statut` | 6 | `valide_par_referent_linguistique` |
| `data/source/reports/validation-lot-omnivoice-2026-10-23.csv` | `statut` | 15 | `validated` |
| `data/source/reports/validation-traductions-referent-2026-10.csv` | `statut_traduction` | 9 | `traduction_en_attente`, `valide_par_referent` |
| `data/source/soninke-samples.jsonl` | `project_status` | 3 | `forme soninkée validée par le référent linguistique le 2026-` |
| `data/source/traductions-17-formes-audio-2026-10-25.csv` | `statut_traduction` | 17 | `valide_par_referent_linguistique` |
| `data/source/variantes-regionales-validees-2026-12-19.csv` | `statut` | 6 | `valide_par_referent_linguistique` |

## File de révision

`reports/english-review-queue.csv` contient une ligne par décision anglaise à prendre
(valeur existante à accepter, corriger ou rejeter). Les enregistrements sans
anglais sont comptés par fichier ci-dessus : ils restent à traduire par un humain,
l'audit ne propose aucune traduction.

