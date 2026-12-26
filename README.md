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
- [Champs, arbres et végétation](docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md)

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
- [Audit détaillé des fichiers WAV et empreintes SHA-256](reports/audio-transfer-audit.md)
