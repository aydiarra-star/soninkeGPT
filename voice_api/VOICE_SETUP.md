# Déploiement du pipeline vocal SoninkeGPT

## Architecture locale du corpus

Le service Render doit être exécuté depuis la racine du dépôt afin de lire le lexique versionné :
- répertoire racine : `. ` (sans espace, valeur Render : `.`) ;
- commande de build : `pip install -r voice_api/requirements.txt` ;
- commande de démarrage : `uvicorn voice_api.main:app --host 0.0.0.0 --port $PORT`.

Le backend lit `data/source/lexique-soninke-fr-base.csv`. La variable facultative `SONINKE_LEXICON_PATH` permet de remplacer ce chemin. Aucune base Supabase ni RPC n'est requise.

Seuls les statuts lexicaux explicitement reconnus comme validés sont retournés :
- `valide_par_referent_linguistique`
- `valide_par_referent`
- `validation_referent_utilisateur`

Les candidats, sources externes à vérifier et formes non résolues sont exclus. La provenance et le statut exact sont conservés dans le contexte envoyé au modèle. Une absence de résultat signifie uniquement qu'aucune attestation admissible n'a été retrouvée par cette recherche ; elle ne prouve pas qu'un mot n'existe pas.

Les liens audio ne sont pas fabriqués : le backend retourne `audio_url: null` tant qu'une URL publique vérifiée et une association exacte ne sont pas disponibles. La validation d'une prononciation ne vaut pas validation d'une traduction.

## Variables Render

- `GROQ_API_KEY` : clé Groq, côté serveur.
- `GROQ_CHAT_MODEL` : modèle de réponse, par défaut `openai/gpt-oss-120b`.
- `GROQ_TRANSCRIPTION_MODEL` : modèle Whisper réservé au français et à l'anglais.
- `SONINKE_STT_URL` : endpoint HTTPS d'inférence SIL pour le soninké ; il accepte un multipart `file` et retourne `{"text":"transcription"}`.
- `SONINKE_STT_TOKEN` : jeton facultatif de l'endpoint SIL.
- `SONINKE_LEXICON_PATH` : chemin facultatif du CSV local ; par défaut le fichier versionné du dépôt.

## Routage vocal

Le navigateur envoie le Blob MediaRecorder à `POST /api/voice` avec `language=snk` par défaut. SIL est utilisé uniquement pour le soninké. Whisper Groq est utilisé uniquement pour `fr` et `en`. Aucun recours à Web Speech API ni à un autre moteur de transcription soninké n'est effectué.

## Activation réelle

Ne déclarer le pipeline prêt en production qu'après :
1. déploiement et test d'un endpoint SIL réel avec un audio soninké ;
2. vérification du chargement du CSV local sur Render ;
3. vérification des associations audio exactes et de leurs URLs publiques ;
4. passage des tests automatisés et d'un essai iPhone réel.

Les tests automatisés ne remplacent pas ces contrôles d'intégration.
