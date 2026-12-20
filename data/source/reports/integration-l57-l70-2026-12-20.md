# Intégration du lot lexical L57-L70 — 20 décembre 2026

## Périmètre

- Registre reçu : 138 formes, explicitement validées par le référent linguistique.
- Lexique actif de référence au démarrage : 5 570 entrées.
- Liste lexicale déjà chargée par l'application : 47 entrées.
- Le registre original et le triage complet sont conservés dans `data/candidates/`.

## Intégration dans le flux chargé par l'application

- 21 formes classées comme nouvelles entrées candidates ont été ajoutées à la liste validée.
- 10 variantes régionales confirmées ont été rattachées à leurs formes actives sans créer de nouvelles entrées.
- `xaña` est ajoutée comme forme sénégalaise distincte, avec `xaɲa` conservée comme variante.
- `yaxi` est conservée comme entrée distincte afin de ne pas effacer les nuances grammaticales avec `yaxu` et `yexi`.
- Les sens homonymiques `texe` (« natte », « fermer ») et `timi` (« sentir », « jouer un instrument ») sont déjà présents dans le registre d'homonymes validés ; ils sont conservés sans réimportation ni doublon.
- Total : 33 lignes ajoutées au flux lexical validé ; le flux passe de 47 à 80 lignes.

## Éléments volontairement non promus

- 7 rapprochements restent en attente : 6 graphies à vérifier et 1 sens à documenter.
- 7 variantes déjà présentes dans le lexique ne sont pas réimportées.
- Les 88 correspondances exactes du registre ne sont pas dupliquées. Les cas de sens supplémentaires et de catégories discordantes consignés dans le rapport de réconciliation restent à traiter séparément, sans écrasement automatique.
- Les 69 candidats du lot antérieur du 18 décembre ne sont pas promus par cette intégration.

## Audio

Le contrôle du lot L57-L70 retrouve désormais les 134 formes distinctes dans la mémoire audio : aucune forme ne reste sans audio exact. Le validateur conservait encore l'ancien seuil de 100 audios manquants, antérieur à l'intégration du lot audio validé ; son seuil par défaut est corrigé à zéro.

## Règles d'affichage

Les sources, références, identifiants documentaires et notes d'audit restent internes. Aucune source n'est affichée dans l'interface publique.

## Validation attendue

Les tests vérifient la distinction stricte entre `ñ` et `ɲ`, la présence des nouvelles formes dans le flux chargé par l'application, la conservation des homonymes déjà validés et l'absence de provenance dans les fiches publiques. La fusion dans `main` reste conditionnée au succès des contrôles CI.

## En attente

- Six graphies à vérifier.
- Un sens à documenter.
