# Démarrage du chantier audio — lot lexical L57-L70

Date : 19 décembre 2026  
Branche : `chore/tri-lot-lexical-2026-12-18`

## Bilan de couverture exact

Le lot lexical L57-L70 comprend 138 lignes validées par le référent, correspondant à **134 formes soninké distinctes** après déduplication des seules graphies strictement identiques. Les homonymes de même graphie ne nécessitent qu'une prise de son de la forme, sauf demande explicite d'exemples audio distincts.

Comparaison avec `data/voice-memory.json` sur la graphie exacte (sans assimiler automatiquement les variantes orthographiques) :

- **32 formes** ont déjà une entrée audio exacte dans l'index : contrôle du WAV réel, de son empreinte et de son statut nécessaire avant liaison.
- **102 formes** n'ont pas d'entrée sous cette graphie exacte : elles sont placées dans la file d'enregistrement avec la voix du référent.
- Aucun audio n'a été généré, remplacé ou déclaré validé par ce travail.

## File opérationnelle

Fichier : `data/source/audio-enrichment-queue-l57-l70-2026-12-19.csv`

Chaque ligne conserve les identifiants lexicaux source, la forme, la glose, la catégorie, la validation lexicale, l'état audio, le chemin éventuellement présent dans l'index et la provenance.

États :
- `audio_exact_indexe_a_controler` : une entrée exacte existe dans l'index JSON, mais la présence physique du WAV et son intégrité restent à vérifier.
- `a_enregistrer_par_referent` : aucune entrée exacte n'est indexée ; enregistrement réel à demander au référent.

## Règles de protection

1. La validation lexicale ne vaut pas validation de prononciation.
2. Les graphies régionales confirmées restent séparées dans la file : un clip d'une variante ne doit pas être attribué automatiquement à l'autre.
3. Ne pas utiliser OmniVoice pour remplacer une prise de voix manquante. Les clones éventuels restent distincts des enregistrements authentiques et exigent une écoute/validation humaine explicite.
4. Ne jamais écraser les WAV historiques validés.
5. Le manifeste historique reste à 576 WAV copiés sur 577 ; `snk-00308` demeure le seul manque connu. La validation humaine des 577 entrées reste intacte ; la lacune est un problème de transfert à résoudre, pas une invalidation de prononciation.

## Priorités d'exécution

1. Vérifier les 32 chemins audio exacts contre les fichiers réels et calculer SHA-256.
2. Enregistrer les 102 formes restantes avec la voix du référent, en conservant une prise par graphie régionale distincte.
3. Contrôler format WAV, durée, silence, intégrité, nommage et correspondance lexicale.
4. Faire écouter le lot au référent ; renseigner le statut de prononciation seulement après validation.
5. Importer les WAV validés dans un lot versionné, puis reconstruire `data/voice-memory.json` et exécuter les tests audio.

## Point technique à traiter avant toute génération automatique

Le générateur actuel parcourt les CSV sous `data/` et normalise certaines graphies pour la recherche audio. Avant de lancer une génération de masse, il faut lui faire respecter explicitement `validation_status` pour ignorer les candidats non validés et s'assurer que les variantes régionales dont la prononciation diffère peuvent avoir des clips distincts. Ce rapport n'active pas de génération automatique.

## Périmètre modifié

La file audio, son validateur et ce rapport sont des outils de préparation. Aucun fichier WAV, `data/voice-memory.json`, lexique actif, grammaire ou fichier audio historique n'a été modifié.


## Deuxième lot d'enregistrement
- Ajout de `data/source/audio-recording-batch-02-l57-l70.csv` : 20 formes supplémentaires sans audio exact, soit 40 formes prêtes à enregistrer au total.
- Le deuxième lot conserve les identifiants de la file principale et les chemins WAV de livraison ; le validateur vérifie désormais les deux lots de 20.
- Aucun clip n'a été généré ou substitué : les prises attendues restent celles du référent.
