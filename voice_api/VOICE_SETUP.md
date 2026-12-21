# Déploiement du pipeline vocal SoninkeGPT

## Variables Render

Configurer uniquement côté serveur :

- `SONINKE_STT_URL` : URL HTTPS d'un endpoint d'inférence SIL qui accepte un multipart `file` et retourne un JSON `{"text":"..."}`.
- `SONINKE_STT_TOKEN` : jeton facultatif si l'endpoint SIL est protégé.
- `SUPABASE_URL` : URL du projet Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` : clé service-role, jamais exposée au navigateur.
- `SUPABASE_VOICE_SEARCH_RPC` : nom de la fonction RPC, par défaut `soninke_voice_search`.
- `GROQ_API_KEY` : clé Groq.
- `GROQ_CHAT_MODEL` : par défaut `openai/gpt-oss-120b`.
- `GROQ_TRANSCRIPTION_MODEL` : par défaut `whisper-large-v3-turbo`.

## Contrat obligatoire de la RPC Supabase

Le code appelle :

```http
POST /rest/v1/rpc/soninke_voice_search
Content-Type: application/json

{"query_text":"forme transcrite","max_results":12}
```

La fonction SQL doit retourner un tableau JSON de lignes comportant :

| Champ | Type attendu | Règle |
|---|---|---|
| `word` | text | graphie originale soninkée |
| `gloss` | text | glose enregistrée |
| `audio_url` | text ou null | URL HTTPS de l'audio lié à cette entrée |
| `attestation_status` | text | valeur exacte `validated` uniquement pour les attestations validées |

Le backend filtre lui-même les lignes dont le statut n'est pas `validated`, et ignore les URL audio qui ne sont pas HTTPS.

**Important :** le schéma physique de la base (nom de table, colonnes et valeurs de statut) doit être confirmé dans le projet Supabase avant d'écrire la fonction SQL. Ce dépôt ne contient pas le DDL de la table des 6 019 entrées ; aucune table ou colonne n'est donc supposée ni créée par cette modification. La RPC doit faire une recherche lexicale conservatrice sur la table réelle, et ne doit pas convertir une similarité phonétique en attestation.

## Contrat de l'endpoint SIL

L'endpoint configuré dans `SONINKE_STT_URL` reçoit le fichier sous le champ multipart `file`. Il doit retourner :

```json
{"text":"transcription"}
```

Le backend utilise exclusivement ce endpoint lorsque `language=snk`. Whisper Groq n'est appelé que pour `language=fr` ou `language=en`.

## Front-end

Le navigateur envoie directement le Blob `MediaRecorder` à `POST /api/voice` avec le champ multipart `file` et `language=snk` par défaut. Aucun header `Content-Type` n'est fixé manuellement : le navigateur ajoute la boundary multipart. Aucune Web Speech API n'est utilisée pour la transcription.

## Activation

Ne déclarer le pipeline prêt en production qu'après :
1. déploiement de l'endpoint SIL et test d'un vrai audio soninké ;
2. création et test de la RPC sur le schéma réel ;
3. vérification que les 6 019 entrées et les 1 452 audios sont correctement reliés ;
4. passage des tests automatisés et d'un essai iPhone réel.
