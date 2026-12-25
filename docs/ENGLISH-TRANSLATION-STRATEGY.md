# Stratégie de traduction anglaise — pivot français, couverture mesurée

Document de travail de la branche `arena/2e29a347-soninkegpt`. Tous les chiffres
ci-dessous sont produits par les scripts du dépôt et vérifiables en une commande.

## 1. Chiffres vérifiés dans les fichiers réels

| Mesure | Valeur | Source |
|---|---|---|
| Lignes du lexique actif | **5 703** | `data/source/lexique-soninke-fr-base.csv` |
| Lignes avec un français | **5 702** | idem (1 ligne sans glose) |
| Lignes portant une colonne `english` | **2** (`good`, `God`) | idem |
| Brouillons anglais produits | **898** = 896 machine + 2 valeurs existantes préservées | `data/translation/english-machine-drafts.json` |
| Entrées sans aucun anglais | **4 805** | idem + `reports/english-pending-translation.csv` |
| Traductions humainement vérifiées | **0** | `data/translation/english-review-status.json` |
| Clés du glossaire pivot | **460** | `data/translation/pivot-english-glossary.json` |
| Sens distincts (casse conservée) | **5 928** | analyse ci-dessous |
| Sens distincts (minuscule) | **5 875** | idem |
| Sens distincts (normalisés, unité de travail) | **5 864** | `reports/english-sense-coverage.csv` |
| Sens distincts non couverts | **5 404** | idem |
| Caractères à traduire (sens dédupliqués) | **110 951** | idem |
| Fichiers audio | **3 473** (264 Mo) | `audio/` |

### Réconciliation arithmétique

`5 703 lignes = 896 (brouillon glossaire) + 2 (anglais existant préservé) + 4 805 (sans anglais)`

Les 4 805 « sans anglais » incluent **1 ligne sans français** : les lignes
*avec* un français et *sans* anglais sont donc **4 804**, et
`5 702 = 896 + 2 + 4 804`. Il n'y a ni double comptage ni entrée perdue : la
somme des trois catégories égale exactement le nombre de lignes.

### Écart sur « 5 868 sens »

Le chiffre de 5 868 provenait d'un comptage ad hoc antérieur. Avec la règle de
découpage du moteur (`/` et `;`), les valeurs reproductibles sont **5 928**
(casse conservée), **5 875** (minuscule) et **5 864** après normalisation
(accents dépliés, ponctuation unifiée), qui est désormais **l'unité de travail**
stockée dans `reports/english-sense-coverage.csv`. L'écart de 60 vient des
variantes de casse et d'accentuation qui fusionnent après normalisation.

## 2. Pourquoi un glossaire ne suffit pas — et ce que disent les chiffres

- Les 460 clés du glossaire couvrent **460 des 5 864 sens (7,8 %)** et
  **896 des 5 702 lignes (15,7 %)**.
- Les 5 404 sens restants totalisent **5 570 occurrences** : la queue est
  extrêmement étalée (chaque sens apparaît en moyenne 1,03 fois).
- Pistes mesurées et écartées comme insuffisantes :
  - repli morphologique (pluriel/féminin) : **1 seul sens** récupérable ;
  - patrons productifs (`variété de X`, `personne qui X`, `action de X`) :
    **79 sens** au total ;
  - gloses multi-mots contenant un mot déjà couvert : 1 034 sens, mais un mot
    commun ne garantit pas la traduction de la locution — inutilisable sans
    invention.

**Conclusion mesurée** : atteindre 100 % de couverture exige une ressource
lexicale externe (moteur de traduction) ou un travail lexicographique humain
massif. Un glossaire, même étendu, ne peut pas couvrir cette queue sans
inventer — ce que la mission interdit.

## 3. Architecture en place (7 couches)

1. **Glossaire contrôlé prioritaire** — `data/translation/pivot-english-glossary.json`,
   clés normalisées, POS vérifiée, refus des doublons après normalisation.
2. **Normalisation robuste** — accents dépliés, apostrophes typographiques
   (`’`) et droites, tirets, ponctuation et espaces unifiés
   (`variété d’arbre` ≡ `variete_d_arbre`).
3. **Repli morphologique contrôlé** — pluriel/féminin résolus vers la même clé
   **uniquement** si la classe grammaticale reste compatible.
4. **Sens multiples** — chaque sens est résolu séparément ; une glose n'est
   traduite que si **tous** ses sens sont couverts. Sinon : aucun anglais
   (`multi_sense_partial`), jamais une demi-traduction.
5. **Fournisseur externe facultatif** — `scripts/translation_providers.py`,
   désactivé par défaut, jamais activé à moitié (clé manquante = erreur
   explicite), résultats toujours `machine_translated`.
6. **Cache permanent** — `data/translation/provider-cache.json` : une
   proposition obtenue une fois est réutilisée sans réseau, ce qui rend la CI
   déterministe et rejouable.
7. **Régénération automatique** — intégrée au workflow de validation à chaque
   modification du lexique, du glossaire, du registre ou des candidats.

### Sorties produites

| Fichier | Contenu |
|---|---|
| `data/translation/english-machine-drafts.json` | brouillons + compteurs + provenance |
| `reports/english-pending-translation.csv` | 1 ligne par entrée sans anglais + motif |
| `reports/english-sense-coverage.csv` | 1 ligne par sens, occurrences, statut, anglais |
| `data/translation/provider-cache.json` | propositions machines mémorisées |
| `data/translation/english-review-status.json` | registre humain (vide, jamais écrit par le pivot) |

## 4. Fournisseurs envisageables — faits vérifiés

Besoin mesuré : **110 951 caractères** pour les 5 404 sens non couverts.

| Fournisseur | Coût | Limites | Confidentialité |
|---|---|---|---|
| **LibreTranslate auto-hébergé** (AGPL-3.0) | gratuit, sans quota | aucune limite auto-imposée ; instance publique payante (~29 $/mois, ~2 000 caractères/appel) | le texte **ne quitte pas** la machine ([1](https://www.promptquorum.com/power-local-llm/libretranslate-review)) |
| **DeepL Developer** | gratuit, **1 M caractères une seule fois** | pas de renouvellement mensuel ([2](https://support.deepl.com/hc/en-us/articles/360021200939-DeepL-API-plans)) | offre gratuite : le texte peut servir à l'entraînement ([3](https://support.deepl.com/hc/en-us/articles/360020685720-Usage-count-and-billing-in-DeepL-API)) |
| **DeepL Growth** | ~23,80 €/mois (12 M caractères/an) | au-delà : ~22 €/million | suppression immédiate du texte |
| **Microsoft Translator F0** | gratuit, 2 M caractères/mois | 50 000 caractères/appel | conditions Azure standard |

Recommandation motivée : **LibreTranslate auto-hébergé** pour un corpus
patrimonial (aucune sortie de données, gratuit, rejouable), ou **DeepL
Developer** si l'on accepte la clause d'entraînement, suffisant puisque
110 951 caractères < 1 000 000.

## 5. Ce qu'il faut fournir pour activer la couverture restante

Rien n'est activé par défaut. Le mécanisme est prêt ; il manque **une décision
et un secret** :

```bash
# LibreTranslate auto-hébergé (recommandé, aucune donnée ne sort)
export SONINKEGPT_MT_PROVIDER=libretranslate
export SONINKEGPT_MT_ENDPOINT=http://127.0.0.1:5000/translate
export SONINKEGPT_MT_API_KEY=<clé de l'instance, même vide si l'instance n'en exige pas>

# ou DeepL (clé gratuite terminée par :fx, ou clé payante)
export SONINKEGPT_MT_PROVIDER=deepl
export SONINKEGPT_MT_API_KEY=<clé>

# puis, une seule fois, pour remplir le cache versionné
python3 scripts/translate_english_from_french.py --provider \
  --cache data/translation/provider-cache.json \
  --queue-output reports/english-pending-translation.csv \
  --sense-output reports/english-sense-coverage.csv
```

En CI, le même script tourne **sans** `--provider` : il relit le cache et reste
déterministe. Les secrets (`SONINKEGPT_MT_API_KEY`) sont à stocker dans les
secrets GitHub, jamais dans le dépôt.

## 6. Garanties maintenues quelle que soit la source

- une traduction de fournisseur est `machine_translated`, jamais
  `human_verified` ;
- `human_verified` n'existe que par une fiche signée du registre humain ;
- aucune valeur anglaise existante n'est écrasée ;
- aucun réviseur, aucune date, aucune signature ne sont fabriqués ;
- une entrée ambiguë reste explicitement en attente, avec son motif ;
- le lexique, les audios et les validations restent inchangés.

## 7. Décision attendue

Choisir l'une des trois options :

1. **LibreTranslate auto-hébergé** — fournir l'URL de l'instance (et la clé si
   elle en exige une) ;
2. **DeepL** — fournir une clé API (gratuite ou payante) ;
3. **Rester au glossaire** — la couverture plafonne à 15,7 % des lignes, le
   reste restant explicitement en attente ; c'est l'état actuel, honnête mais
   partiel.

Aucune de ces options ne dégrade les garanties ci-dessus.
