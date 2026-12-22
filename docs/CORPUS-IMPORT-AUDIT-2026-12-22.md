# Audit de consolidation du corpus SoninkeGPT — 22 décembre 2026

## Objectif
Réunir dans l'index applicatif les données linguistiques fournies et validées par le référent au fil des conversations, sans confondre les données validées avec les éléments à vérifier, sans écraser les homonymes et sans inventer de traduction.

## Sources intégrées ou chargées par l'application

| Source | Volume | Traitement |
|---|---:|---|
| `data/source/lexique-soninke-fr-base.csv` | Lexique principal | Chargement principal ; homonymes et sens distincts conservés |
| Lot T–W du 22/12 | 125 formes/entrées fournies | 124 lignes intégrées au lexique principal ; `Tinne` est déjà conservé dans la liste lexicale validée (80 lignes), sans doublon ; les homonymes explicites restent distincts ; `Tinte` conserve sa glose absente |
| `data/source/liste-lexicale-validee-2026-10-25.csv` | 80 lignes | Chargement des validations explicites |
| `data/candidates/lot-l57-l70-2026-12-19.csv` | 138 lignes | 138 entrées explicitement validées chargées comme validées |
| `data/candidates/lot-referent-2026-12-18.csv` | 69 formes | Toutes conservées et recherchables au statut `a_verifier` ; aucun rapprochement phonétique automatique |
| `data/source/variantes-regionales-validees-2026-12-19.csv` | 6 paires | Les deux graphies restent recherchables ; variantes et gloses confirmées sont conservées |
| `data/candidates/document-2026-12-18.csv` | 489 fiches | 485 fiches extraites du document « Mots soninké.docx » + troisième devinette restaurée + trois proverbes retrouvés aux pages 18 et 22 ; 42 salutations, 32 proverbes/citations et 3 devinettes ; statut candidat |
| `data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json` | Lot de référence du 22/12 | Proverbes, expressions, salutations, vocabulaire, conjugaison et lexique K déjà validés |
| `data/grammaire/grammar-retrieval.json` | 8 groupes de règles | Contexte grammatical indexé ; les règles non confirmées restent signalées |

## Corrections et distinctions protégées

- `toxo` = nom individuel ; `toxono` = laisser. La ligne applicative du lot T–W qui associait « laisser » à Toxo est corrigée vers Toxono ; l'archive source originale reste conservée et annotée.
- `tawo` : « échauffer » et « avoir chaud / être chaud » sont traités comme un même emploi confirmé, pas comme deux entrées artificiellement séparées.
- `tewo/tawo` : l'ancienne source externe associe `tawo` comme variante de `tewo`. Ce rattachement n'est pas confirmé par le référent ; il est conservé dans la source et signalé comme arbitrage, mais ne sert pas à faire remonter une seconde fiche pour `tawo`.
- `taballe` : un seul instrument, avec deux usages documentés.
- `timi` : « sentir » et « jouer d'un instrument » restent deux sens distincts.
- `tanpi` : « se fatiguer » et « être fatigué » restent tous deux accessibles.
- Les sens confirmés `xobo` = acheter, `gaga` = vendre, `bange` (naître/éclater/créer) et `bagandi` (engendrer/aider à mettre bas/faire sortir) sont indexés sans écraser les autres formes.
- `betu` (suivre), `boore` (se déshabiller / tourterelle-pigeon) et `buusu` (effeuiller / tirer vers dehors) conservent leurs sens multiples sans écrasement.
- `barama` (marmite), `bera` (place de village), `taballe` (même instrument, deux usages) et les deux emplois de `tanpi` sont conservés.
- `xobo` = acheter ; `gaga` = vendre.
- Les 69 formes du lot du 18/12 restent consultables comme candidates, notamment les expressions de salutations et les formes proches à arbitrer (`saxufo/suxufo`, `faaba-tugunne`, `maharaba`, `mba`).
- Les variantes régionales `bundanne/bundanŋe`, `xarallenme/xarallenma`, `xaranne/xaranŋe`, `xarannaana/xaranŋaana`, `gacce/gace` et `gaga/gage` restent liées sans imposer une graphie unique.
- Les devinettes du document du 18/12 sont au nombre de trois. Trois proverbes omis lors de l'extraction initiale ont également été restaurés depuis la page 18 : `Yaali wo sere be ga nti tappe mulla, manne xa na nwalla kaccingolli tiŋeye ya`, `Soron ñan xawa tini an da nwujamu, xa nñinme ma xawa tini du da nwujamu` et `Sere d'i faaba taaxu bere baane kanma, ken lanti an faaba ñaana njoota`. La troisième, sur la sueur (`futten`), est conservée comme candidate à vérifier.

## Règles de qualité

1. Une entrée explicitement validée est consultable comme validée.
2. Une entrée seulement fournie ou extraite d'un document reste consultable comme candidate et affiche son statut.
3. Une entrée sans glose reste retrouvable par sa forme source, mais n'est jamais traduite par invention.
4. Un homonyme ou une acception distincte n'est pas fusionné avec un autre sens.
5. Les variantes sont recherchables sans remplacer les graphies originales.
6. Les notes de provenance et de validation restent conservées.
7. Les audios attestent la prononciation seulement ; ils ne valident pas automatiquement une traduction.

## Vérifications automatisées

La CI doit couvrir :
- les tests linguistiques/audio et le banc bilingue ;
- les 124 lignes du lot T–W intégrées au lexique principal, plus `Tinne` déjà présent dans la liste validée, et les homonymes ;
- le contrôle strict des doublons non autorisés ;
- les 489 fiches documentaires, les 32 proverbes/citations, les trois devinettes et le statut candidat ;
- les 138 lignes L57–L70 explicitement validées ;
- les six paires régionales et leur recherche ;
- les tests navigateur mobile.

Ce manifeste décrit la consolidation prévue par les fichiers et les tests ; un déploiement n'est considéré comme terminé qu'après réussite du workflow de publication Pages.
