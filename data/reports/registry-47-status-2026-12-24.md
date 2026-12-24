# Registre lexical — chantier des 47 formes (24 décembre 2026)

## Objet
Ce chantier prépare un registre de candidats séparé du lexique actif. Le registre distingue validation linguistique, preuve indépendante, validation audio et autorisation juridique.

## État des 47 formes examinées
- 18 noms et 29 verbes ont fait l'objet d'une validation déclarée par l'utilisateur dans les échanges de travail.
- Cette validation utilisateur ne remplace pas une validation par un locuteur indépendant.
- Les formes et gloses extraites de l'annexe lexicale de Denis Creissels (2016), publiée sous CC BY-NC-SA 4.0, ne sont pas copiées dans ce fichier ni autorisées pour le corpus commercial.
- Aucun de ces candidats n'est déclaré admissible à la production par ce chantier.
- Aucune entrée du lexique actif n'a été modifiée.

## Contrôle CI du registre
- Workflow : `Validate lexical registry scaffold`.
- Exécution du 24 décembre 2026, run ID `51483648151`.
- Résultat observé : `success`.
- Étapes réussies : installation Python, validation du schéma et de la barrière juridique, contrôle `git diff --check`.
- Ce résultat valide uniquement le squelette et ses garde-fous ; il ne valide ni les sens des 47 formes, ni leurs exemples, ni les droits de réutilisation, ni le lexique actif.

## Champs obligatoires
Le schéma JSON impose notamment :
- forme et variantes, variété linguistique et catégorie grammaticale ;
- sens français et anglais avec statut explicite ;
- notes grammaticales et transitivité ;
- exemples et état de validation ;
- statut audio, statut des droits, preuves et contrôle des collisions ;
- une porte de production explicitement bloquée par défaut.

## Règle de production
La propriété `production_eligible` est fixée à `false` dans le schéma. Un candidat ne peut être considéré pour production qu'après vérification séparée de tous les éléments applicables : sens, variété, grammaire, exemples, collisions, droits commerciaux, audio si requis et tests de régression.

## Prochaine phase
1. Construire une grille d'élicitation originale, sans recopier les définitions ou exemples de la source NC-SA.
2. Faire confirmer chaque forme, sens, variété, ton et construction par un locuteur/contributeur identifié et autorisé.
3. Rédiger les traductions françaises et anglaises à partir de ces validations originales.
4. Contrôler les collisions contre le lexique actif et les homonymes potentiels.
5. Conserver la traçabilité juridique interne ; ne pas intégrer une ressource dont les droits commerciaux ou les obligations d'attribution sont incompatibles avec le produit.

## Fichiers
- `data/candidates/lexical-registry-schema-2026-12-24.json` : schéma de validation.
- `data/candidates/lexical-registry-template-2026-12-24.csv` : en-tête du registre, sans données lexicales copiées.
