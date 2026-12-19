# Audit de présence des 32 audios indexés — L57-L70

Date de contrôle : 19 décembre 2026  
Révision contrôlée : `818bfa685aee35418812977f857932b9117f5491`

## Résultat

- Entrées audio exactes à contrôler dans la file : **32**.
- Chemins WAV retrouvés dans l'arbre Git de cette révision : **32/32**.
- Chemins absents : **0**.
- Les tailles en octets et les identifiants Git blob sont consignés dans `data/source/audio-indexed-files-audit-l57-l70-2026-12-19.csv`.

## Interprétation

La présence de chaque chemin est confirmée dans le dépôt. Cela ne constitue pas encore une validation du contenu audio : le contrôle n'a pas téléchargé ni décodé les WAV, n'a pas calculé de SHA-256 local, et n'a pas procédé à une écoute. Les champs de prononciation validée présents dans la file sont conservés comme métadonnées antérieures ; cet audit ne les étend pas à de nouvelles formes.

Les 32 lignes gardent donc le statut `audio_exact_indexe_a_controler` jusqu'au contrôle du contenu, de la correspondance mot/fichier et de l'intégrité WAV. Aucun fichier audio n'a été modifié, généré ou remplacé.

## Préservation

- Aucun fichier des 577 enregistrements historiques n'a été modifié.
- Le fichier historique manquant `snk-00308.wav` reste un sujet de récupération distinct.
- Les variantes régionales ne sont pas substituées les unes aux autres.
