# Chaîne contrôlée des traductions anglaises du lexique

## Étape 1 — file de travail sans modification du lexique

`scripts/prepare_english_gloss_queue.py` exporte les entrées dont :
- la glose française existe déjà ;
- le champ anglais est vide.

La file conserve l'identifiant lexical, la forme soninkée, la catégorie, les variantes, la provenance et le statut lexical. Les entrées sans glose française sont exclues et comptabilisées : aucune traduction n'est devinée.

Exemple :

```bash
python scripts/prepare_english_gloss_queue.py --limit 100 --output /tmp/english-batch-0001.csv
python scripts/prepare_english_gloss_queue.py --offset 100 --limit 100 --output /tmp/english-batch-0002.csv
```

Le fichier produit est un artefact de travail, jamais le lexique central. Le champ `translation_status` reste `a_generer` et `english_candidate` reste vide jusqu'à une étape de traduction distincte.

## Règles obligatoires pour les étapes suivantes

1. Traduire uniquement le texte de la glose française fourni ; ne pas déduire un nouveau sens depuis la forme soninkée.
2. Conserver les sens séparés par `/`, `;` ou toute autre segmentation explicite ; ne pas réduire les homonymes.
3. Ne pas fusionner les formes ni les variantes.
4. Préserver les identifiants, les sources et les statuts lexicaux.
5. Les propositions générées restent `a_verifier` et ne sont jamais exposées comme anglais validé.
6. Une entrée sans glose française exploitable reste dans une file de clarification.
7. L'intégration au lexique central exige une revue et des tests dédiés ; aucune écriture automatique depuis cet export.

## Limite volontaire de cette première étape

Ce générateur prépare des lots déterministes et traçables. Il n'appelle aucun service externe, ne nécessite aucune clé secrète et ne prétend pas avoir traduit les entrées. Le moteur de traduction devra être ajouté séparément avec un fournisseur configuré, des sorties structurées, un contrôle des champs et une revue humaine avant intégration.
