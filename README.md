# SoninkeGPT

**L'assistant vocal de la langue soninké.**

SoninkeGPT est un assistant vocal et pédagogique soninké–français. Il repart sur
une base logicielle neuve tout en réutilisant, de manière sélective et traçable,
le patrimoine linguistique déjà constitué dans
[Soninké TTS Libre](https://github.com/aydiarra-star/xamxam-xara).

## Fonctionnalités

- **Parler et écouter** : micro, enregistrement et réponses lues avec la voix
  de référence du corpus.
- **Traduction** français ↔ soninké : les phrases complètes du corpus sont prioritaires. Si aucune phrase n'est attestée, SoninkeGPT compose une proposition à partir des mots disponibles et des segments audio existants, avec le statut « assemblage indicatif — phrase non attestée », les éléments manquants signalés et sans inventer de mot.
- **Niveaux d'apprentissage** : débutant, intermédiaire, avancé.
- **Favoris** : enregistrer un mot, une phrase ou une expression et le
  réécouter plus tard.
- **Lexique et audios** : 1 416 entrées et 942 audios indexés (enregistrements historiques et audios
  générés, avec leurs statuts de validation), filtrables par soninké, français ou audio.
- **Contrôle linguistique** : aucune forme bambara, malinké, peul, wolof,
  dioula ou arabe présentée comme du soninké ; les formes non vérifiées sont
  signalées au lieu d'être inventées.

L'affichage pédagogique suit toujours l'ordre **SONINKÉ ↓ TRADUCTION FRANÇAISE**,
avec le statut de validation de la forme.

## Interface

Palette maîtresse de trois couleurs — `#B8860B`, `#FAF6E9`, `#1A1A1A` —
complétée par la teinte secondaire `#6B4F1D` et ses déclinaisons. Ombres
douces, bordures fines, un seul halo chaud très discret, aucun dégradé
décoratif. Icônes SVG limitées aux usages utiles : microphone, audio,
traduction, favori.

Le bouton micro est l'action vocale principale du composeur : aplat doré, libellé
« Parler » sur grand écran, état « J'écoute » avec halo pendant l'écoute. Les
blocs pédagogiques affichent les repères **SONINKÉ** et **FRANÇAIS** autour de la
flèche verticale, avec le statut d'attestation. Les titres de l'accueil et les
formes soninké utilisent une fonte éditoriale pour distinguer la langue du texte
d'interface.

## Groupes lexicaux documentaires

- [KANMU — Ciel, univers, temps, saisons et phénomènes atmosphériques](docs/GROUPES-LEXICAUX-KANMU-JI.md#kanmu--ciel-univers-temps-saisons-et-phénomènes-atmosphériques)
- [JI — Eau, hydrologie et terres du fleuve](docs/GROUPES-LEXICAUX-KANMU-JI.md#ji--eau-hydrologie-et-terres-du-fleuve)
- [Végétation, agriculture, faune, poissons, pêche et encens](docs/GROUPES-LEXICAUX-ETHNOBOTANIQUE-FAUNE-PECHE-ENCENS.md)
- [Champs, arbres, végétation, fruits, légumes, poissons et animaux — inventaire de recherche sans omission](docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md)
- [Index consolidé des lots faune 01–10, élevage, chasse, pêche et agriculture](docs/CONSOLIDATION-LOTS-LEXICAUX-FAUNE-01-10.md)

Ces groupes conservent les recherches et les formes candidates séparément du lexique validé. Ils ne sont pas chargés dans les réponses de production avant validation du référent.

## Documentation linguistique

- [Contrôle linguistique et statuts d'attestation](docs/LINGUISTIC-QUALITY.md)
- [« Être » et « avoir » en soninké : traductions et conjugaison](docs/VERBES-ETRE-AVOIR.md)
- [Tous les mots du document soninké, ordonnés, avec traduction, sens et définition](docs/MOTS-DOCUMENT-SONINKE.md)
- [Définitions des 182 verbes du document, à valider par le référent](docs/DEFINITIONS-VERBES-A-VALIDER.md)
- [État des définitions du lexique : 1442 entrées définies sur 1442](docs/DEFINITIONS-LEXIQUE.md)
- [Questions au référent : 172 gloses à trancher](docs/QUESTIONS-REFERENT.md)
- [Définitions rédigées, lisibles par machine](data/source/definitions-redigees.csv)
- [Paradigmes être/avoir, lisibles par machine](data/source/paradigmes-etre-avoir.csv)
- [Liste des formes écartées](data/validation/non-soninke-forms.json)
- [Voix de référence sur tous les contenus audio](docs/AUTHENTIC-VOICE.md)

## Priorité immédiate : transfert sans perte
- Manifeste historique de 577 entrées : [copie source](data/source/manifest-577-review.csv)
- [Plan de transfert, provenance et contrôle des licences](docs/TRANSFER-PLAN.md)
- [Rapport du premier transfert audio](reports/audio-transfer-summary.md)
- [Audit détaillé des fichiers WAV et empreintes SHA-256](reports/audio-transfer-audit.csv)

Le propriétaire du corpus confirme que les 577 enregistrements ont été écoutés et validés par lui-même, dans sa propre voix, avec une prononciation correcte. Cette validation humaine est distincte de la présence technique des fichiers WAV dans ce dépôt. L'ancien état du manifeste indiquait 576 WAV accessibles et un fichier introuvable pour `snk-00308` (« n ») ; cette incohérence doit être réconciliée en recherchant l'original, sans remettre en cause la validation humaine et sans régénérer artificiellement l'audio. Le workflow d'import produit un audit des fichiers effectivement copiés.

## Principes
1. Préserver les graphies, variantes, sens multiples, exemples et provenance.
2. Distinguer les entrées confirmées des candidats à vérifier.
3. Ne pas altérer le dépôt source.
4. N'intégrer les données externes qu'avec provenance et droits de réutilisation vérifiés.
5. Construire ensuite l'application : recherche Soninké→Français et Français→Soninké, fiches lexicales, écoute audio, suggestions/corrections et outils d'administration.

## Nouveau lot lexical — tête et visage
- [20 entrées ajoutées et procédure audio avec la voix du référent](docs/HEAD-FACE-LEXICON-AUDIO.md)
- [File des 20 enregistrements à réaliser](data/source/head-face-audio-recording-queue.csv)
- [Liste d'entrée pour la génération vocale](data/source/head-face-tts-wordlist.csv)
- [Notebook de génération avec la voix de référence (Google Colab)](notebooks/OmniVoice-Tete-Visage-Voix-Referent.ipynb)

Les nouvelles formes sont conservées dans le lexique avec le statut `fourni_par_referent_a_verifier`. Aucun WAV correspondant n'a été trouvé parmi les 577 audios historiques; les enregistrements doivent être réellement fournis et validés avant d'être liés aux fiches.

## Ressources externes à examiner
- [Asawan — lexique Soninké–Français–Anglais](https://www.asawan.org/fr/lexique_soninke)
- [CNRS / LGIDF — ressources sur le soninké](https://lgidf.cnrs.fr/node/25)
- [Dictionnaire Soninké–Français](https://dicosoninke.wordpress.com/)
- [Glosbe Soninké–Français](https://fr.glosbe.com/snk/fr)
- [Glosbe Français–Soninké](https://fr.glosbe.com/fr/snk)

Ces références sont des sources d'audit et de découverte, pas une autorisation automatique de copier leurs bases complètes.

## Lecture sans voix robotique

La lecture emploie uniquement les WAV de la voix du référent, sans synthèse du
navigateur. Voir [le fonctionnement et les limites de couverture](docs/AUTHENTIC-VOICE.md), ainsi que le [guide de génération locale sur CPU](docs/LOCAL-CPU-VOICE.md). Une forme sans WAV n’est jamais remplacée
par une voix standard.
