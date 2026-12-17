# Import du corpus soninké CC BY 4.0 — 17 décembre 2026

## Source et attribution

Données issues de `oscarmedra/snk_engine`, révision publique consultée le 17 décembre 2026.

- Source : https://github.com/oscarmedra/snk_engine
- Corpus : `corpus/valide/`
- Licence des données : Creative Commons Attribution 4.0 International (CC BY 4.0)
- Auteur à créditer : noah-medra (ORCID 0009-0003-6018-9802)
- Citation demandée : noah-medra (ORCID 0009-0003-6018-9802), « snk_engine — soninké : structure de la langue, moteur de conjugaison et corpus parallèle », 2026. https://github.com/oscarmedra/snk_engine — CC BY 4.0

La licence des données est distincte de celle du code du projet source. Elle autorise la réutilisation commerciale et l'entraînement de modèles, sous réserve de l'attribution.

## Contenu importé

Le fichier `data/source/snk-engine-corpus-cc-by-4.0-2026-12-17.jsonl` contient **781 paires soninké–français** nouvelles par rapport au corpus local existant.

- Les 5 paires déjà présentes dans `soninke-samples.jsonl` ont été écartées après comparaison normalisée ; la clé de déduplication conserve désormais les diacritiques/tons côté soninké et neutralise les accents côté français.
- Les fichiers `validation_01/02/03` conservent explicitement `origin=moteur` et le statut « relue par le locuteur » : elles ne sont pas présentées comme des phrases spontanées.
- Les textes du locuteur, les exercices grammaticaux et les exemples issus du moteur gardent leur fichier et identifiant d'origine.
- Chaque ligne conserve la licence, l'attribution, l'URL source, le fichier, l'identifiant de phrase et les métadonnées disponibles.

## Utilisation dans SoninkeGPT

Le chargeur fusionne ce corpus avec les exemples déjà présents et dédoublonne les paires Soninké–français. Les exemples deviennent accessibles à la recherche corpus-first et au contexte envoyé au moteur conversationnel.

**Limite importante :** ces 781 exemples enrichissent la mémoire de phrases et les contextes lexicaux. Ils ne sont pas comptés comme 781 nouveaux lemmes et aucune traduction mot à mot n'est déduite automatiquement. Les formes lexicales absentes doivent être examinées séparément et confirmées avant promotion dans le lexique principal.


## File de formes à examiner par le référent

Le fichier `data/candidates/snk-engine-lexical-review-2026-12-17.csv` contient **37 formes** rencontrées dans au moins deux phrases distinctes et absentes des inventaires lexicaux/candidats consultés ainsi que des travaux grammaticaux en attente. Chaque ligne donne la fréquence et jusqu'à deux contextes bilingues avec leurs identifiants source.

Ces formes restent au statut `a_classifier`. La liste peut contenir des lemmes, des variantes, des flexions ou des éléments grammaticaux : aucune glose mot à mot n'est ajoutée. Le référent doit d'abord classer chaque forme et confirmer son sens avant une éventuelle intégration au lexique principal.
