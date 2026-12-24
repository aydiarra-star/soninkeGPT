# Quarantaine non destructive — import lexical du 18 décembre 2026

Date de contrôle : 2026-12-24
Branche source : `feat/mots-soninke-categories-2026-12-18`
Branche de référence : `main`
Base commune vérifiée : `3e1cea8a0e0f2a47e0881a38d9ea555571729d96`

## Résultat de la comparaison des identifiants

- Lignes réellement ajoutées par la branche source depuis la base commune : **485**.
- Identifiants déjà utilisés dans le lexique actuel de `main` : **133**.
- Identifiants absents du lexique actuel de `main` : **352**.
- Doublons d'identifiants dans le lot ajouté : **0**.

## Décision de sécurité

Aucune ligne n'est injectée dans le lexique actif. Les 133 collisions sont conservées dans le fichier de quarantaine avec leur identifiant source d'origine, sans écraser les entrées de `main`. Les 352 autres lignes sont également conservées séparément : leur statut linguistique reste candidat et leur présence dans un lot documentaire ne vaut pas validation linguistique ou audio.

Le fichier de quarantaine attribue un identifiant technique propre à chaque ligne (`DOC18-CAND-xxxx`) et conserve l'identifiant source dans `source_record_id`. Il ne modifie aucun audio, aucune entrée validée, aucun code applicatif et aucune donnée de `main`.

## Étapes nécessaires avant intégration active

1. Arbitrer les 133 collisions d'identifiants avec le lexique actuel.
2. Réattribuer des identifiants stables aux entrées retenues, sans perdre les liens documentaires ni les files audio.
3. Vérifier les sens, variantes, exemples et sources avec le référent linguistique.
4. Ne créer une file audio qu'après validation linguistique ; aucun audio n'est validé sans écoute explicite.
5. Importer dans le lexique actif seulement après validation des contrôles de schéma, d'unicité et des tests applicatifs.
