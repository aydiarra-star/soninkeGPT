# Audit de présence des 32 audios indexés — L57-L70

Date de contrôle : 19 décembre 2026  
Révision contrôlée : `818bfa685aee35418812977f857932b9117f5491`

## Résultat

- Entrées audio exactes à contrôler dans la file : **32**.
- Chemins WAV retrouvés dans l'arbre Git de cette révision : **32/32**.
- Chemins absents : **0**.
- Les tailles en octets et les identifiants Git blob sont consignés dans `data/source/audio-indexed-files-audit-l57-l70-2026-12-19.csv`.

## Interprétation

La présence de chaque chemin est confirmée dans le dépôt. Le validateur CI vérifie désormais également que chaque WAV est décodable par le module standard Python `wave`, que son encodage est PCM non compressé, que ses paramètres audio sont cohérents et qu'il contient des trames. Ce contrôle technique ne remplace pas l'écoute humaine ni la vérification que le mot prononcé correspond à la fiche. Les champs de prononciation validée présents dans la file sont conservés comme métadonnées antérieures ; cet audit ne les étend pas à de nouvelles formes.

Les 32 lignes gardent donc le statut `audio_exact_indexe_a_controler` jusqu'à l'écoute et la confirmation de la correspondance mot/fichier. Le contrôle CI de décodage PCM est un garde-fou d'intégrité technique, pas une validation linguistique. Aucun fichier audio n'a été modifié, généré ou remplacé.

## Préservation

- Aucun fichier des 577 enregistrements historiques n'a été modifié.
- Le fichier historique manquant `snk-00308.wav` reste un sujet de récupération distinct.
- Les variantes régionales ne sont pas substituées les unes aux autres.
