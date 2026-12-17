# Revue des sources et priorisation lexicale — 17 décembre 2026

## Décision générale

Cette revue prépare le prochain passage avec le référent linguistique. Elle **n'ajoute aucun lemme au lexique actif** et ne transforme aucune traduction de phrase en glose mot à mot. Les 37 formes ci-dessous restent des candidates extraites du corpus CC BY 4.0 de `snk_engine`, avec leurs contextes et identifiants conservés dans `data/candidates/snk-engine-lexical-review-2026-12-17.csv`.

Une fréquence mesure le nombre de phrases où la forme apparaît dans le corpus analysé ; elle ne prouve ni le statut de lemme, ni une définition, ni l'appartenance à toutes les variétés soninkées.

## Ordre de revue proposé

### Priorité 1 — candidats lexicaux avec contextes concrets

Ces formes méritent d'être présentées en premier au référent, car leurs deux contextes donnent des indices convergents sur un domaine d'usage. Les indices ne sont pas des traductions validées.

| Forme | Fréquence | Indice contextuel à vérifier |
|---|---:|---|
| `dji` | 4 | Eau / contexte de jeu dans l'eau et de versement dans un récipient |
| `locolou` | 4 | Lieu d'apprentissage / école, dans deux scènes après ou avant les cours |
| `yité` | 3 | Arbre / végétation, dans deux contextes de lieu |
| `guné` | 2 | Lieu de culture / champ, dans deux scènes de déplacement |
| `lomunu` | 2 | Enfants, dans deux scènes familiales |
| `kawu` | 2 | Parenté, dans deux contextes parlant d'un oncle |
| `kamu` | 2 | Ciel / météo, dans deux phrases sur le ciel et les nuages |
| `sorékompé` | 2 | Espace de préparation des repas / cuisine |
| `wetiéti` | 2 | Monnaie rendue / changement, dans deux scènes de paiement |
| `xobono` | 2 | Cadre familial ou domestique ; sens exact à préciser |
| `yokuni` | 2 | Objets ou produits dans une scène d'achat ; catégorie à confirmer |
| `niani` | 2 | Quantité / nombre dans deux phrases contenant une indication de pluralité |

### Priorité 2 — formes à analyser comme morphologie, syntaxe ou variantes possibles

Ne pas créer une entrée lexicale avant d'avoir déterminé si la forme est un lemme, une flexion, une particule, un mot composé ou une variante.

- `yigane` (6) et `yigué` (6) : les contextes concernent l'action de manger ; comparer d'abord au lemme déjà présent `yige` et aux constructions nominales/verbales du corpus.
- `yeli` (4) : apparaît dans un contexte impératif de déplacement ; comparer aux formes déjà connues pour « venir » avant toute création.
- `daŋa-ni` (2) : forme segmentée avec suffixe apparent ; vérifier la construction grammaticale et la forme de base.
- `adi` (3) et `odi` (2) : vérifier si ce sont des séquences fusionnées par la tokenisation (par exemple pronom + élément grammatical), plutôt que des lemmes.
- `gui` (2) : contexte interrogatif et séquence de déplacement ; déterminer sa fonction grammaticale.
- `kou` (3), `okou` (4) et `ikou` (2) : comparer aux inventaires de pronoms, déterminants et marqueurs de nombre déjà présents.
- `gaaga-na` (2) : vérifier la segmentation et la fonction dans les enchaînements temporels.
- `riya` (2) : vérifier si la forme est un marqueur temporel ou un lexème autonome.
- `Ma-ma` (2) : vérifier la convention d'écriture du terme de parenté et sa relation avec les entrées existantes.

### Priorité 3 — contexte insuffisant ou sens potentiellement polysémique

À garder dans la file, sans proposer de glose tant que le référent n'a pas clarifié les occurrences.

- `yéréxaté` (6) : fréquence élevée, mais les contextes ne suffisent pas à isoler le sens du mot.
- `dimma` (5) : apparaît dans des constructions temporelles différentes ; vérifier la segmentation et les sens.
- `guiri` (4) : scènes de réveil et d'instruction ; fonction exacte à déterminer.
- `téh` (4) : scènes d'achat et de repas ; vérifier la graphie, le sens et les variantes.
- `baka` (2) : contextes liés au moment du jour ; ne pas conclure à une glose.
- `diomou` (2) : prédication sur l'état d'un membre de la famille ; sens exact à confirmer.
- `kiyi` (2) : les deux contextes ne suffisent pas à déterminer si la forme est temporelle, directionnelle ou autre.
- `lamané` (2) et `lémané` (2) : formes proches ; vérifier si variantes, homonymes ou mots distincts.
- `mina` (2) : deux contextes interrogatifs/spatiaux ; déterminer la fonction.
- `muma` (2) : contextes de durée et d'étendue ; vérifier la valeur exacte.
- `sangana` (2) : contextes de jeu ; vérifier la forme de base et sa catégorie.
- `yokuni` est également conservé en priorité 1 pour sa récurrence en contexte d'achat, mais sa glose reste ouverte.

## Audit des sources lexicales externes

| Source | Données annoncées | Licence / provenance trouvée | Décision |
|---|---|---|---|
| `snk_engine` | 1 790 formes dans le vocabulaire publié ; 428 données comme attestées par au moins deux sources indépendantes | Données, corpus et documentation CC BY 4.0 ; provenance par entrée (`locuteur`, SIL 2016, guide 2020, glossaire) | Continuer à exploiter uniquement les données explicitement couvertes par la licence et conserver les étiquettes de provenance. Une forme issue de SIL ou d'un glossaire n'est pas automatiquement validée par le référent de la variété cible. |
| ASJP — liste Soninké | Liste comparative d'environ 40 concepts | Base ASJP CC BY 4.0 ; la fiche Soninké cite comme source sous-jacente une liste Asawan consultée en mars 2009 | Source de comparaison et de repérage seulement. Ne pas promouvoir automatiquement : liste ancienne, transcription comparative et variété à vérifier. L'attribution ASJP doit accompagner tout extrait éventuel. |
| Asawan / SIL — lexique trilingue Soninké–Français–Anglais | Application en ligne et téléchargement annoncé de 17,25 Mo | La page du lexique ne donne pas de licence spécifique ; la page Copyright d'Asawan indique que les contenus appartiennent à SIL International sauf mention contraire. Les archives SIL indiquent CC BY-NC-SA 4.0 par défaut pour les fichiers d'archives, sauf indication propre à la ressource. Le fichier téléchargeable n'a pas été relié à une notice et à une licence précise dans cet audit. | **Pas d'import commercial ni de copie de données** tant que SIL/Asawan n'a pas confirmé par écrit la licence du lexique exact. Peut servir de piste de vérification manuelle sans recopier ses entrées. |
| Open-Data-Mauritania | Dictionnaire soninké–français annoncé à 708 entrées | Le README annonce CC BY 4.0 pour les données produites par le dépôt, mais précise que les jeux externes gardent leur licence d'origine. La licence spécifique et la provenance du fichier dictionnaire ne sont pas établies par les éléments consultés | **Pas d'import** tant que la licence et la provenance de ce fichier précis ne sont pas confirmées. |
| Dictionnaire Soninké–Français en ligne (dicosoninke.wordpress.com) | Interface de consultation Soninké → Français et Français → Soninké | Aucune licence ou provenance des entrées n'est affichée sur la page consultée. | Ne pas scraper ni importer ; demander l'autorisation et la provenance des données. |
| Glossaire Soninkara (Hadiya Wagué, 2006) | Glossaire Soninké–Français annoncé comme incomplet | Auteur nommé, mais aucune licence de réutilisation n'est affichée sur la page consultée. | Source de repérage seulement ; pas de copie/import sans autorisation explicite. |
| MauriCorpus — arabe ↔ soninké | Environ 2 000 paires ; côté arabe annoncé comme traduit automatiquement | CC BY-NC-SA 4.0 | Ne pas intégrer au corpus général ou à un entraînement commercial sans autorisation distincte. Ne pas traiter les traductions automatiques comme lexique validé. |
| Mayoiga / Soninke-dataset | 1 306 paires soninké–français (contes, devinettes, phrases courantes, magazine) | CC BY-NC-SA 4.0 ; compilation de sources comprenant notamment SIL, Soninkara et un ouvrage publié | Pas d'intégration dans un produit commercial ni de redistribution dans le corpus principal. Les droits des œuvres sources doivent rester respectés ; usage de recherche non commerciale seulement après vérification des conditions applicables. |

## Sources et attributions à conserver

- noah-medra (ORCID 0009-0003-6018-9802), *snk_engine — soninké : structure de la langue, moteur de conjugaison et corpus parallèle*, 2026, CC BY 4.0 : https://github.com/oscarmedra/snk_engine
- Wichmann, Søren, Eric W. Holman, Cecil H. Brown, Matthew S. Dryer, and Qibin Ran (eds.), *The ASJP Database*, version 21, 2025, DOI: https://doi.org/10.5281/zenodo.16736409, CC BY 4.0.
- Open-Data-Mauritania, README et dépôt : https://github.com/mwimlmauritania-byte/Open-Data-Mauritania — licence de chaque fichier à vérifier séparément.
- MauriCorpus, dépôt et fiche de données dans Open-Data-Mauritania — CC BY-NC-SA 4.0 selon le README du dépôt.
- Asawan, *Soninke-French-English lexicon* : https://www.asawan.org/en/Soninke_lexicon ; copyright : https://asawan.org/en/impressum.
- SIL Senegal, conditions d'utilisation des archives (CC BY-NC-SA 4.0 par défaut sauf indication contraire) : https://senegal.sil.org/resources/archives.
- Dictionnaire Soninké–Français en ligne : https://dicosoninke.wordpress.com/ — aucune licence affichée dans la page consultée.
- Hadiya Wagué, *Glossaire de mots*, Soninkara (28 août 2006) : https://www.soninkara.com/langue/apprendre-le-soninke/glossaire-de-mots.html — aucune licence affichée dans la page consultée.
- Mayoiga, *Corpus Parallèle Soninké-Français*, Hugging Face : https://huggingface.co/datasets/Mayoiga/Soninke-dataset — CC BY-NC-SA 4.0 ; 1 306 paires compilées depuis plusieurs sources.

## Étape suivante

Présenter d'abord au référent les formes de priorité 1, avec leurs deux contextes exacts depuis le CSV source. Pour chaque réponse, enregistrer séparément : forme entendue, graphie préférée, glose, catégorie grammaticale, variante/région, exemple validé et niveau de validation. Tant que ces champs ne sont pas confirmés, la forme reste dans les candidats et n'alimente ni le lexique actif ni le moteur de traduction.

## Contre-vérification du 17 décembre

Les 37 formes ont maintenant été rapprochées de la page complète du vocabulaire publié de `snk_engine` et comparées au lexique principal ainsi qu'au registre d'homonymes de SoninkeGPT. Voir `docs/SNK-37-CANDIDATES-VOCABULARY-CROSSCHECK-2026-12-17.md` pour le tableau détaillé, les lignes sources et les conflits à préserver.

Cette revue identifie des correspondances fortes (notamment `dimma`, `dji`, `yeli`, `kamu`, `kawu`, `ma-ma`, `mina`, `muma`, `niani`, `yerexate`, `yoku-ni`) et des formes proches qui peuvent être flexionnelles ou régionales. Elle ne promeut aucune entrée automatiquement.

Points de vigilance : `Ma-ma` (grand-mère) ne doit pas être fusionné avec `mama` (entrée SIL/IPS à vérifier, autre sens) ; `yokuni` (choses) ne doit pas être fusionné avec `yokkuni` (entrée existante à sens différent) ; `kawu` peut recouper `kaawu` déjà validé ; `dji` peut être une variante de `ji` ; `dimma` et `dinma` doivent rester distincts jusqu'à arbitrage.
