# Équivalents anglais–soninké validés

Les deux équivalences ci-dessous ont été explicitement confirmées par le référent linguistique le 23 décembre 2026 et sont intégrées au lexique actif.

## Correspondances validées

| Anglais | Soninké | Français | Exemples confirmés |
|---|---|---|---|
| good | `sire` | bon / bonne | `Yougo sire` = a good man ; `Yaxare sire` = a good woman |
| God | `Alla` | Dieu / Allah | `Alla sire nya ni` = God is good |

La forme `bo` n'est pas retenue comme adjectif correspondant à `good` : le référent confirme `sire` pour le sens adjectival « bon / bonne ».

## Règles de fiabilité

- Le repli anglais local lit uniquement les champs anglais explicites des entrées confirmées.
- Les exemples et extraits de dictionnaire ne sont jamais transformés automatiquement en traductions.
- Les entrées candidates ou en attente de validation ne sont jamais présentées comme des traductions confirmées.
- Aucun audio, manifeste audio, enregistrement de référence ou donnée de voix n'est modifié.

Le champ `english` est désormais disponible dans le lexique principal ; les autres lignes restent vides tant qu'une équivalence anglaise n'a pas été confirmée.

## Règle stricte de vérification anglaise (registre humain)

Depuis l'audit des sources lexicales du 25 décembre 2026, la règle précédente
(« les champs anglais explicites des entrées confirmées ») est remplacée par une
règle plus stricte : **une traduction anglaise n'est vérifiée que si elle possède
une fiche correspondante dans `data/translation/english-review-status.json`**.

Une fiche ne vaut vérification que si elle réunit :

| Condition | Champ | Valeur attendue |
|---|---|---|
| Statut de la revue anglaise | `status` | `verified` |
| Méthode de revue | `review_method` | `human` |
| Réviseur nommé | `reviewer` | identifiant non vide |
| Date de revue | `reviewed_at` | date ISO `AAAA-MM-JJ` valide |
| Identité lexicale | `soninke`, `french`, `variants`, `english` | strictement identiques à la ligne du lexique |

Conséquences explicites :

- `valide_par_referent_linguistique`, `valide_par_referent`, `validated`,
  `approved`, `confirmed` **ne valident jamais une traduction anglaise** : ce sont
  des statuts de validation lexicale soninké/français, pas des revues anglaises.
- Un statut de statut ne peut pas servir de statut de revue : une fiche dont le
  champ `status` vaudrait `valide_par_referent_linguistique` est rejetée.
- Une revue non humaine (`review_method` différent de `human`) est rejetée.
- Une fiche dont l'identité lexicale a changé est rejetée (fiche obsolète).
- En mode anglais, une glose non vérifiée affiche « English translation awaiting
  human verification » ; elle n'affiche jamais la valeur brute du CSV.
- Les exemples, définitions et extraits de sources ne deviennent jamais une
  traduction anglaise.
- Aucun mot, aucune définition validée, aucun audio et aucun manifeste audio n'est
  modifié, remplacé ou régénéré par ce dispositif.

Le registre est volontairement **vide** tant qu'un humain n'a pas signé chaque
fiche : `{"schema_version": 1, "entries": {}, "source_entries": {}}`.

### Portée visible de cette règle

Les deux équivalences historiques `good = sire` et `God = Alla` restent présentes
dans le champ `english` du lexique, mais elles ne sont **plus publiées en mode
anglais** tant qu'une fiche humaine signée (réviseur + date) ne les confirme pas.
Les réactiver demande une décision explicite du propriétaire des données.

## Inventaire multilingue et file de révision

`scripts/audit_english_lexicon_coverage.py` inventorie **tous** les fichiers
structurés de `data/source` et `data/candidates` (CSV, JSON, JSONL) et distingue
strictement :

- les traductions anglaises présentes (valeurs réellement lexicales) ;
- les traductions anglaises vérifiées par un humain (fiche de registre concordante) ;
- les traductions anglaises manquantes ;
- les valeurs qui sont en réalité des statuts, y compris dans des colonnes qui
  ressemblent à une revue anglaise (`review_status`, `validation_status`,
  `statut_traduction`, `pronunciation_validation`…).

Artefacts générés (internes, jamais affichés dans l'interface publique) :

- `reports/english-lexical-inventory.json` — inventaire exhaustif, comptages par fichier ;
- `reports/english-lexical-inventory.md` — synthèse lisible ;
- `reports/english-review-queue.csv` — file de révision exploitable (une ligne par
  décision anglaise à prendre, motif et valeur existante inclus).

L'audit ne propose et n'invente aucune traduction : il ne fait que classer
l'existant. `python3 scripts/audit_english_lexicon_coverage.py --check` échoue si
les artefacts versionnés ne correspondent plus aux données.

## Provenance et interface publique

Les sources, licences, URL et citations restent des données internes de provenance.
Elles ne doivent pas être affichées dans l'interface publique ; ce document et les
rapports de `reports/` sont internes au dépôt.

## Pivot français → anglais (traduction automatique permanente)

Le français validé du lexique est la **langue pivot**. Aucune recherche
linguistique n'est relancée sur les mots soninké, les audios ou les traductions
françaises déjà vérifiés :

    SONINKÉ → FRANÇAIS VALIDÉ → BROUILLON ANGLAIS AUTOMATIQUE

`scripts/translate_english_from_french.py` produit
`data/translation/english-machine-drafts.json` à partir de
`data/translation/pivot-english-glossary.json`.

### Trois statuts, jamais confondus

| Statut | Origine | Affichage dans l'application |
|---|---|---|
| `human_verified` | fiche signée de `english-review-status.json` | glose + badge « Human-verified translation » |
| `machine_translated` | pivot français → anglais | glose + badge « Machine translation · pending human review » |
| `needs_review` | valeur anglaise existante non signée, ou ambiguïté | valeur si elle existe + badge « English draft · pending human review » |

La phrase soninké reste inchangée : seule la glose anglaise est produite.

### Règles de production (anti-invention)

- Une glose française n'est traduite que si **tous** ses sens sont couverts par le
  glossaire et si la classe grammaticale est compatible (`verbe` → `to …`,
  `nom`, `adjectif`, `adverbe`, ou entrée marquée `any`).
- Une glose partiellement couverte ne produit **aucun** anglais
  (`multi_sense_partial`) : une demi-traduction inventerait le sens manquant.
- Une glose de travail (`sens non établi`, `à identifier`, statut lexical) n'est
  jamais traduite.
- Une valeur anglaise existante n'est **jamais** écrasée : elle est conservée et
  marquée `needs_review`.
- Un brouillon n'est valide que pour l'identité exacte (soninké + français) qui l'a
  produit ; après une modification, il devient obsolète et n'est plus affiché.
- Le générateur n'écrit jamais `reviewer`, `reviewed_at` ni `review_method` : une
  traduction machine ne fabrique aucune signature humaine.

### Intégration permanente, pas un script isolé

`validate-app.yml` exécute le pivot à chaque modification de `data/source/**`,
`data/candidates/**`, du glossaire, du registre ou du lexique :

1. tests du pivot ;
2. régénération des brouillons ;
3. `--check` ;
4. `git diff --exit-code -- data/translation/english-machine-drafts.json`.

Une nouvelle entrée dont le français permet une traduction obtient donc son
anglais **dans la même PR**, et la PR échoue si le fichier généré n'est pas
committé. Les mêmes contrôles existent pour l'inventaire (`reports/`).

### Couverture restante et fournisseur externe

La stratégie mesurée (chiffres, architecture, coûts et confidentialité des
fournisseurs, secrets à configurer) est décrite dans
[`ENGLISH-TRANSLATION-STRATEGY.md`](ENGLISH-TRANSLATION-STRATEGY.md).

### Limite assumée

Le glossaire pivot est **extensible mais partiel** : il ne couvre pas les 5 868
sens distincts du lexique. Les entrées non couvertes restent explicitement sans
anglais (`no_glossary_match`, `multi_sense_partial`, `ambiguous_gloss`,
`category_unknown`) : aucune couverture artificielle n'est produite. Faire
progresser la couverture se fait en enrichissant le glossaire, ou en branchant un
moteur de traduction externe à la place du glossaire (l'architecture le permet),
sans jamais changer les garanties ci-dessus.
