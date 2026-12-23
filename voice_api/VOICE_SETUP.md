# Configuration du pipeline vocal SoninkeGPT

## Architecture de déploiement

Le service Render existant conserve sa configuration :
- répertoire racine : `voice_api` ;
- commande de build : `pip install -r requirements.txt` ;
- commande de démarrage : `uvicorn main:app --host 0.0.0.0 --port $PORT` ;
- contrôle de santé : `/health`.

Le lexique reste versionné dans `data/source/lexique-soninke-fr-base.csv`. Le backend le lit depuis la racine du dépôt via le chemin calculé à partir de `voice_api/main.py`. `SONINKE_LEXICON_PATH` peut remplacer ce chemin si nécessaire. Aucune base Supabase n'est requise.

## Variables d'environnement

- `GROQ_API_KEY` : obligatoire pour les réponses conversationnelles et la transcription française/anglaise.
- `GROQ_CHAT_MODEL` : modèle de réponse, par défaut `openai/gpt-oss-120b`.
- `GROQ_TRANSCRIPTION_MODEL` : modèle Whisper réservé au français et à l'anglais.
- `SONINKE_STT_URL` : endpoint HTTPS SIL pour la transcription soninké. Il doit accepter un multipart nommé `file` et renvoyer un JSON avec `text` ou `transcription`.
- `SONINKE_STT_TOKEN` : jeton Bearer facultatif pour l'endpoint SIL.
- `SONINKE_LEXICON_PATH` : chemin facultatif du CSV local.

Ne pas renseigner de valeur fictive pour `SONINKE_STT_URL`. Le backend refuse les URL non HTTPS et les adresses locales. Sans cette variable, la route soninkée retourne une erreur explicite (503) et ne bascule pas vers Whisper.

## Routage et règles linguistiques

Le navigateur envoie directement le Blob MediaRecorder à `POST /api/voice` avec le champ `language` :
- `snk` : endpoint SIL configuré par `SONINKE_STT_URL` ;
- `fr` ou `en` : Whisper Groq.

Après transcription, la recherche locale exige une correspondance exacte avec la forme soninkée, une variante explicitement enregistrée ou la glose française exacte. Seules les lignes dont le statut contient une validation humaine reconnue, sans statut candidat ou non résolu concurrent, peuvent alimenter la réponse. La provenance et le statut sont conservés. Une transcription STT n'est jamais considérée comme une validation lexicale.

Aucun lien audio n'est inventé : `audio_url` reste nul tant qu'une association publique exacte n'a pas été vérifiée.

## Critères de mise en service

Les tests automatisés valident le contrat API, les routes et les garde-fous lexicaux. Ils ne remplacent pas :
1. le déploiement d'un véritable endpoint SIL ;
2. un essai avec un enregistrement soninké réel ;
3. la vérification du chargement du CSV sur Render ;
4. un essai du parcours vocal sur iPhone.

Ne déclarer la transcription soninké opérationnelle qu'après ces vérifications.
