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
