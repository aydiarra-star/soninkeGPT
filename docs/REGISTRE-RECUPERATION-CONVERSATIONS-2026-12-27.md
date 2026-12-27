# Registre maître de récupération des recherches lexicales — 27 décembre 2026

**But :** servir d'index unique vers toutes les recherches, listes, mots, groupes de mots, expressions, phrases, corrections et lots retrouvés dans les conversations SoninkeGPT.

**Politique :** consolidation additive seulement. Ne pas écraser les formes, sens, homonymes, variantes, graphies tonales, provenances, variétés ou statuts. La validation d'une glose ne valide pas automatiquement la prononciation ; la validation d'un audio ne valide pas automatiquement le sens. Aucune phrase soninkée ne doit être fabriquée en concaténant des mots isolés.

## 1. Corrections lexicales directement confirmées par le référent

| Forme exacte | Sens confirmé | Statut | Règle |
|---|---|---|---|
| `xoso` | casser, briser ; se casser, se briser | user_validated | Sens confirmé par le référent ; le dictionnaire possède aussi une collision `xoso1` / `xoso2` (dont « vaincre »). Rattacher la validation au sens « casser » sans fusionner les deux homonymes ni effacer « vaincre ». |
| `xude` | ver (sens général) | user_validated | Sens général. |
| `dugunoxo` | ver de terre utilisé comme appât pour pêcher les poissons | user_validated | Sens spécialisé ; entrée distincte de `xude`. |
| `bante` | absent | user_validated | Forme voulue ; ne pas écrire `benti` pour ce sens. |
| `benti` | sens documentaire à examiner | needs_review | Garder séparé de `bante`. |
| `bentu` | casser, rompre | user_validated | Ne pas confondre avec `xoso` sans preuve d'équivalence. |
| `bala` / `bara` | forme verbale « refuser » | user_validated | Conserver les deux formes liées selon la validation ; ne pas les normaliser l'une en l'autre. |
| `balaaxu` | refus (nom) | user_validated | Nom distinct des formes verbales. |
| `tooxe` (saisie aussi `Tooxe`) | mal ; douleur ; faire mal | user_validated | Exclure les anciennes gloses « poisson », « poison », « venin ». |
| `tooxinte nia ni` | « ça fait mal » | user_validated | Exemple exact du référent ; contexte : piqûre d'abeille. |
| `Ni xutu jara` | « je me venge » | user_validated | Phrase entière validée ; ne pas extrapoler les sens isolés de `xutu` ou `jara`. |

### Corroboration documentaire sans fusion

- `binbaga` — « se venger » et `binbagande` — « vengeance » sont des formes documentaires distinctes de la phrase directement validée `Ni xutu jara`. Garder la phrase utilisateur et les entrées documentaires séparées jusqu'à arbitrage linguistique.
- `bante` a des formes dérivées documentaires `bantene` et `bante-ye` dans le document de référence ; ne pas déduire d'autres dérivés.
- Les formes `xoso`, `bentu` et `tooxe` ne doivent pas être fusionnées par ressemblance de sens. Pour `xoso`, préserver explicitement les deux fiches homonymes `xoso1` et `xoso2` du rapport d'arbitrage ; la validation récente confirme le sens « casser / briser » de la fiche correspondante. Le lot 22 contient aussi `Xoso` = « mois, lune » dans `data/source/audio-lot-22-validated-queue.csv`, avec le statut lexical `valide_par_referent_linguistique`. C'est un homonyme distinct du sens « casser / briser » confirmé directement. L'audio du lot 22 est documenté comme 199 WAVs validés, avec un `ra` supplémentaire validé via la file complémentaire du lot 23, soit 200 audios confirmés au total ; ne pas interpréter le découpage des files comme une entrée manquante. Ne pas fusionner `Xoso` « mois / lune » avec `xoso` « casser » ni avec `xaso` / `qaso`.

## 2. Groupes de mots graphiques, répétitions et constructions

Ces formes ont été relevées dans les échanges « Poursuite des mots graphiques » et « Diversifier les enregistrements ». Les résumés disponibles ne restituent pas toujours le contexte ni la glose exacte. **Les formes sont conservées, mais les sens ci-dessous ne sont pas complétés par conjecture.**

| Formes exactes relevées | Statut | Action |
|---|---|---|
| `kutu kutu`, `kutukutunde`, `kutu-kutu` | à rattacher à la source | Glose proposée pour `kutu-kutu` : « morceler » ; non validée par l'utilisateur. Vérifier répétition/dérivation. |
| `wuruwuruye`, `wuru-wuru` | à rattacher à la source | Glose proposée pour `wuru-wuru` : « courir très vite / se précipiter » ; non validée par l'utilisateur. |
| `sanqi-sanqi` | à rattacher à la source | Glose proposée dans un ancien relevé : « disperser complètement » ; non validée par l'utilisateur. |
| `fonne-fonne` | à rattacher à la source | Glose proposée : « un petit peu / peu à peu » ; non validée par l'utilisateur. |
| `buru-buru` | à rattacher à la source | Glose proposée : « à l'excès » ; non validée par l'utilisateur. |
| `baane-baane` | à rattacher à la source | Glose proposée : « un à un » ; non validée par l'utilisateur. |
| `fillo-fillo` | à rattacher à la source | Glose proposée : « deux à deux » ; non validée par l'utilisateur. |
| `koota wo koota`, `sere wo sere`, `debe wo debe` | à rattacher à la source | Préserver comme séquences multi-mots ; ne pas attacher les éléments. |
| `do no` / `doono` | paire à arbitrer | Ne pas fusionner la forme libre et la forme attachée. |
| `ga nta` / `ganta` | paire à arbitrer | Ne pas fusionner la forme libre et la forme attachée. |
| `ma nta` / `manta` | paire à arbitrer | Ne pas fusionner la forme libre et la forme attachée. |
| `yige raxe` / `yigeraxe` | paire à arbitrer | Paire proposée comme forme libre / lexicalisée ; glose non récupérée. |
| `mini raxe` / `miniraxe` | paire à arbitrer | Paire proposée comme forme libre / lexicalisée ; glose non récupérée. |
| `kara`, `kari`, `kare`, `wari` | formes à réexaminer | Le résumé antérieur associait des sens, mais l'attestation complète manque ; ne pas importer ces gloses sur la seule base du résumé. |



### 2.1 Oppositions tonales relevées — non validées

Les oppositions suivantes ont été proposées dans le travail de mots graphiques. Conserver les tons et les graphies exactes, mais ne pas les promouvoir comme sens validés sans confirmation du référent :

| Forme | Glose de travail | Statut |
|---|---|---|
| `qáwá` | être humide | proposition documentaire / non validée |
| `qáwà` | se ressembler | proposition documentaire / non validée |
| `kárá` | casser | proposition documentaire / non validée |
| `kàrá` | mourir | proposition documentaire / non validée |

### 2.2 Textiles, vêtements et couture — relevé comparatif Kingi

Les gloses ci-dessous sont celles d'un relevé comparatif antérieur. Elles ne constituent pas une validation Gajaaga/Bakel et ne doivent pas être fusionnées avec des formes proches sans preuve.

| Forme exacte | Glose de travail | Statut |
|---|---|---|
| `Kotolle` | coton | Kingi / comparatif ; non validé à Bakel |
| `Hariire` | soie | Kingi / comparatif ; non validé à Bakel |
| `Geese` | fil | Kingi / comparatif ; non validé à Bakel |
| `Meselle` | aiguille | Kingi / comparatif ; non validé à Bakel |
| `Xemeccu` | ciseaux | Kingi / comparatif ; non validé à Bakel |
| `Fendeli` | pagne de dessous | Kingi / comparatif ; non validé à Bakel |
| `Kufune` | bonnet | Kingi / comparatif ; non validé à Bakel |
| `Belifata` | pagne des fillettes | Kingi / comparatif ; non validé à Bakel |
| `Wuno` / `ñuno` | pantalon | conserver les deux graphies ; non validé à Bakel |
| `Doroke` | chemise | Kingi / comparatif ; non validé à Bakel |
| `Doroka-xoore` | grand boubou | Kingi / comparatif ; non validé à Bakel |
| `Kamisoolu` | camisole | Kingi / comparatif ; non validé à Bakel |
| `gèesê` | fil de chaîne | notation tonale source ; non validé à Bakel |
| `hàllê` | fil de coton | notation tonale source ; non validé à Bakel |
| `kòtóllè` | coton | notation tonale source ; non validé à Bakel |
| `mèséllè` | aiguille | notation tonale source ; non validé à Bakel |
| `gàrâ` / `gàrâ` | indigo / teinture | conserver les notations exactes ; relation à vérifier |
| `líhí` | coudre / être cousu | glose de travail ; non validé à Bakel |
| `lúusá` | coudre de manière espacée | glose de travail ; non validé à Bakel |
| `yirhame` | pagne / tissu | glose de travail ; non validé à Bakel |
| `tama` | pièce de tissu tissée | glose de travail ; non validé à Bakel |
| `bakha khoulé`, `bakha biné`, `bula`, `yiraame` | glose non récupérée | formes à conserver sans traduction inventée |

## 3. Lots et listes lexicales récupérés

### 3.1 Lot 27 — 800 validations explicites

- Le référent a confirmé **800/800 lignes** le 27 décembre 2026.
- **799 formes distinctes** ; les 800 lignes gardent les sens et homonymes distincts.
- Correction explicite : `Maro` = « riz », et non `mano`.
- Les deux sens de `ñambi` (igname / manioc) restent deux lignes distinctes.
- `Tinte` est confirmé comme forme, mais sa glose française manque ; aucune traduction ne doit être inventée.
- Registre de décision : `data/review/lot27-candidates-800-validation-queue.csv`.
- File de travail audio : `data/source/audio-lot-27-validated-queue.csv`.
- Audit d'intégration lexicale, dans la branche de la PR #360 (pas encore dans `main`) : `data/reports/lot27-lexicon-integration-audit.json`.
- File anglaise de la PR #360 : `data/review/lot27-english-translation-queue.csv` (758 lignes : 757 gloses françaises à traduire et une ligne sans glose française, `Tinte`).
- PR de validation et préparation de la file audio : [#355](https://github.com/aydiarra-star/soninkeGPT/pull/355) — **fusionnée** ; les fichiers de validation et la file de revue audio sont désormais dans `main`.
- PR de mise à jour des statuts lexicaux : [#360](https://github.com/aydiarra-star/soninkeGPT/pull/360) — **encore ouverte, non fusionnée**.

**État vérifié :** PR #355 est fusionnée. La PR #360 signale 800 correspondances exactes forme+glose, 768 statuts à mettre à jour (32 déjà validés), 0 glose anglaise ajoutée depuis la revue existante, 757 gloses anglaises à traduire depuis le français et 1 glose française manquante (`Tinte`). Ne pas fusionner la mise à jour des statuts lexicaux du lot 27 avant la couverture anglaise exigée, la vérification des doublons et les tests. Aucun audio du lot 27 n'est validé ni généré dans ce travail : l'écoute explicite reste obligatoire.

### 3.2 Lot L57–L70

Les 138 fiches sources sont conservées dans `data/candidates/lot-l57-l70-2026-12-19.csv`. La PR #358, fusionnée, a intégré 22 sens lexicaux validés qui manquaient et 12 variantes régionales confirmées, sans écraser les homonymes. Les formes non intégrées restent disponibles dans le fichier source. Distinguer les formes déjà présentes (`toori`, `tene`, `tugume`, `tone`, `teppu`, `toxono`) des nouvelles fiches.

### 3.3 Lots historiques et candidats CNRS/LGIDF

- PR #356 fusionnée : 212 fiches de recherche linguistiquement confirmées par le référent, mais maintenues dans `data/candidates/` et non automatiquement promues au lexique actif ; droits de réutilisation encore à vérifier.
- PR #357 fusionnée : 107 candidats historiques avec statut de validation linguistique mis à jour ; les fiches restent candidates et les licences CC BY 4.0 / droits non clarifiés restent exclues.
- PR #353 fusionnée : neuf formes documentaires conservées comme candidates à vérifier — `Alikeebu`, `Alimaami`, `Aliyatiime`, `Ala`, `Anmiina`, `Annebi`, `Anniye`, `Araba`, `Arijanna`. Validation audio ne vaut pas validation lexicale.

### 3.4 Lot lexical T–W et nombres

- Le lot T–W du 22 décembre : 124 lignes intégrées ; `Tinne` déjà présent dans la liste validée, sans doublon. Le test du lot vérifie les identifiants attendus et les statuts.
- PR #359 fusionnée : nombres cardinaux confirmés et variantes `Filli`, `Sikki`, `Naxati`, `Karagi`, `tanmi`, `tanfille`, `keme`, `kamo filli` (« deux cents ») et `wujune` (« mille »). Les gloses anglaises sont dérivées du français.

### 3.5 Lot 3 — 25 enregistrements audio validés, numéros 51 à 75

Le référent a explicitement confirmé « Je valide les 25 » le 27 décembre 2026 à 11:57 pour le lot 3, numéros 51 à 75. Le contexte du chantier et le fichier `data/candidates/audio-review-lot-03-25.csv` confirment qu'il s'agit de la validation des **25 enregistrements audio** (écoute utilisateur et validation utilisateur). **Ne pas interpréter cette validation audio comme une validation indépendante des gloses lexicales.** Les formes et gloses ci-dessous sont conservées telles que relevées ; leur statut lexical reste celui de chaque entrée centrale.

`barati`, `baratinte`, `baratibare`, `baraxate`, `baraxato`, `baraxatonde`, `bare`, `barigon`, `bariki`, `basa`, `basalle`, `bataaxe`, `batalla`, `bati`, `batikanxoore`, `batise`, `batiye`, `battaana`, `battamaxe`, `battara`, `battaranlenme`, `battaransere`, `allanbatte`, `batula`, `batundo`.

Les gloses relevées dans le lot sont : `barati` — croiser / poser de travers ; `baratinte` — croisé ; `baratibare` — novembre ; `baraxate` — gros / corpulent / trapu ; `baraxato` — grossir ; `baraxatonde` — grossissement ; `bare` — lit / couchette ; `barigon` — barrique ; `bariki` — bénir ; `basa` — bassin ; `basalle` — oignon ; `bataaxe` — lettre / message ; `batalla` — modalité optative ; `bati` — suivre / louer ; `batikanxoore` — temple à Jérusalem ; `batise` — raser la tête d'un nouveau-né au huitième jour ; `batiye` — obligation religieuse ; `battaana` — adepte / quelqu'un qui obéit ; `battamaxe` — successeur / adjoint ; `battara` — inutile / bon à rien ; `battaranlenme` — vaurien ; `battaransere` — vaurien ; `allanbatte` — adoration de Dieu ; `batula` — courtisan ; `batundo` — mouton gardé à la maison. Ne pas confondre ce lot audio 3 (numéros 51–75) avec le lot 01 de collecte : les numéros 51–75 du lot 01 sont des prompts français, pas des mots soninkés.

## 4. Poissons, pêche et douleur — distinctions validées

### Six formes génériques pour « poisson »

Les six graphies validées le 27 décembre restent six entrées distinctes :
- `Ñaxe`
- `ɲexen`
- `nexe`
- `fenin`
- `ñeexe`
- `ɲexe`

La validation porte sur le sens « poisson », pas sur une synonymie, une variété dialectale ou une espèce zoologique. Ne pas convertir automatiquement `ɲ` en `ñ`.

### Variétés et pêche

- `bakkata`, `boona`, `bapore`, `bapoore` : variétés de poissons confirmées ; garder les graphies séparées et les gloses détaillées de l'entrée centrale.
- `bisi` : matériel / pratique de pêche au fretin ; ce n'est pas une espèce de poisson.
- `dolla` : candidat documentaire à vérifier, non promu.
- `tooxe` n'appartient pas au champ « poisson » : sens « mal / douleur / faire mal ».

### Autres termes de pêche et formes aquatiques — attestations documentaires à vérifier

- `Crène` — nylon de pêche.
- `gorin puncce` — hameçon.
- `dibininoxo` — ver de terre / appât ; garder cette forme documentaire séparée de `dugunoxo`, dont la définition utilisateur est précise.
- `sawta` — herminette utilisée pour déterrer les vers.
- `botoxa` — boue de berge.
- `fanŋe` — fleuve ; `xaaru` — mares et marigots.
- `bologan xoore` — débarcadère de Bakel ; c'est un toponyme rapporté, pas un nom commun.
- `balde` — nom de poisson documentaire associé à *Heterotis niloticus*.
- `wandoone` — nom de poisson documentaire associé à *Brycinus leuciscus*.
- `xuude` — chenille / ver dans une source documentaire ; `bandanŋe` — gros ver / chenille. Conserver ces formes séparément de `xude` et `dugunoxo`.

**Homonymes et gloses concurrentes à conserver :** `bakkata` est également attesté pour colombe / variété de tourterelle ; `boona` a une glose documentaire « poisson avec mamelles » et une autre « mollet ». Ces sens non aquatiques restent des fiches distinctes à examiner, sans écraser le sens de poisson validé. `dolla` reste un candidat documentaire décrit comme un poisson d'environ 20 cm, blanc/noir, de faible valeur commerciale ; ne pas le promouvoir sans confirmation.

Référence de contrôle : PR #339 fusionnée ; test `tests/fish-tooxe-referent-validation.test.cjs`.

## 5. Végétation, agriculture, faune, climat, hydrologie et ethnobotanique

Ces grands dossiers sont déjà présents dans le dépôt et ont des tests dédiés. Ils doivent être traités comme des sources canoniques de recherche, sans recopier leurs lignes dans ce registre index.

| Domaine | Fichier de référence | État |
|---|---|---|
| Champs, arbres et végétation | `docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md` | PR #328 fusionnée ; documentation de recherche, non promue automatiquement. |
| Agriculture, végétation, fruits, faune, anatomie animale, oiseaux, reptiles, insectes, hydrologie, climat, poissons et pêche | `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv` | 434 lignes documentaires, consultables avec statut à vérifier. |
| Attestations directes ethnobotanique/faune/pêche | `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv` | 41 attestations ; 39 validées, Fassobara à vérifier, gellé à clarifier selon l'audit. |
| Dossier explicatif végétation/faune/pêche/encens | `docs/GROUPES-LEXICAUX-ETHNOBOTANIQUE-FAUNE-PECHE-ENCENS.md` | PR #324 puis #326 fusionnées ; statuts et provenances conservés. |
| KANMU et JI | `data/grammaire/grammar-retrieval.json` et `data/source/lexique-soninke-fr-base.csv` | 37 identifiants KANMU-001–012 et JI-001–025 représentés au lexique central ; PR #330 fusionnée. |
| Ciel, univers, temps, saisons, climat, eau et inondations | dossier de recherche KANMU/JI et sources Chastanet/ORSTOM-IRD | Formes et divergences préservées ; ne pas fusionner `xaso` / `qaso`, ni les formes de crue sans arbitrage. |

### Formes botaniques, anatomiques et hydrologiques récupérées

**Arbres, plantes et parties végétales :**
- `gellé` — paniers / nattes ; attestation locale rapportée, détails à vérifier.
- `khamé` — *Guiera senegalensis* ; identification locale déjà validée.
- `kide` — *Adansonia digitata* (baobab), attestation documentaire à comparer.
- `nete` — *Parkia biglobosa* (néré), attestation documentaire à comparer.
- `sexenne` — *Balanites aegyptiaca*, attestation documentaire à comparer.
- `gowé` / `gawé` — paire de formes à conserver ; sens et identification à retrouver.
- `yíttè` — arbre ; `yíttírénmè` — fruit ; `dárè` — feuille ; `ñìimê` — racine ; `kórómè` — écorce ; `hùugê` — fleur ; `sókkè` — herbe.
- `yaahé`, `xande`, `turunba` / `Touroumba`, `waayé` / `Wayé` : identifications détaillées ci-dessous ; garder les graphies et divergences documentaires.

**Parenté, personnes et parties du corps — formes tonales relevées :**
- `tóxò` — prénom ; `jànmû` — nom.
- `yàxàrê` — femme ; `yúgò` — homme ; `sèrê` — homme.
- `lémínè` — enfant ; `yàqqê` — épouse ; `kìinê` — mari / bœuf porteur.
- `sàaxê` — mère ; `hàabê` — père ; `yáaxè` — œil ; `Súgò` — chèvre.
- Statut : formes issues d'un inventaire de recherche ; préserver les tons et les sens rapportés, sans promotion Gajaaga/Bakel tant que la variété et l'attestation ne sont pas confirmées.

**Ciel, temps, saisons, climat et eau :**
- `kiye` — soleil / jour.
- `xaso` / `qaso` — lune ; ne pas fusionner automatiquement.
- `ñugu ji` — eau des Pléiades ; `jin buru` — mauvaise pluie.
- `baawo` / `getimaare` — formes à comparer.
- `ŋaame` / `ŋaami` / `ŋaamindi` — inondation / crue ; conserver les graphies distinctes.
- `alimansoco`, `xaare`, `kaawa` / `kaawandi` / `kaawaye`, `ji-n-batte`, `ji-n-kalle`, `gede`, `fara`, `xomi` — formes du dossier hydrologie/climat ; les sens individuels non explicitement récupérés restent à vérifier.
- Sources de recherche à garder liées : Monique Chastanet, IRD/Ibis Press (2002), pp. 189–203 ; ORSTOM/IRD (1984), enquêtes Gajaaga/Bakel et Gidimaxa. Les données Kingi, Mali et autres variétés restent comparatives.

### Corrections botaniques et fruits retrouvées

- `yaahé` — *Piliostigma reticulatum*.
- `xande` — *Combretum micranthum*.
- `turunba` / `Touroumba` — *Calotropis procera* ; graphies liées comme indiqué par le référent.
- `waayé` / `Wayé` — *Mitragyna inermis* ; conserver la contradiction documentaire mauritanienne (*Anogeissus leiocarpus*) au lieu de l'effacer.
- Fruits cultivés : `mango` — mangue ; `namasa` / `namaasa` — banane ; `buyagi` — goyave ; `lenburu` — agrumes/orange ; `lenburu malace` — citron ; `lenburu linwe` — orange/clémentine/mandarine ; `lenburu xaxace` — pamplemousse.

Ces éléments doivent conserver leurs sources, la variété géographique et le niveau de validation du dossier correspondant. Une identification botanique ne valide pas automatiquement une graphie ni un usage médicinal.

## 6. Phrases, proverbes, salutations et expressions

### Phrases directement rapportées dans les échanges

- `Ni xutu jara` — « je me venge » (validée par le référent).
- `N yi rini goli kumbene` — « je viendrais travailler demain ».
- `Kumbene n goli` — « travail demain ! ».
- `Suxuba fane debén yaxaru daga hanŋe`.
- `Yougo xasse`.
- `Yougo xirisse tewoyi ya`.
- `Lemunu Mpai ecolu (xaranka)`.
- `o fay Dakar`.
- `n tewoyi ten ŋa ŋi`.
- `O Moxo gomu` / `o duguta`.
- `I da batu taaxundi misiiden xooren di` — attestation documentaire, traduction tronquée dans le résumé ; ne pas compléter.

Les phrases sans statut de validation explicite doivent rester « à rattacher / à vérifier ». Ne pas les utiliser comme preuve de grammaire sans source et contrôle locuteur.

### Proverbes et devinettes

Le lot de référence du 22 décembre `data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json` contient des proverbes, expressions et salutations explicitement validés par le référent ; son métadonnée précise qu'aucun audio n'est fourni dans ce lot.

Trois proverbes retrouvés dans le dossier documentaire :
- `Yaali wo sere be ga nti tappe mulla, manne xa na nwalla kaccingolli tiŋeye ya`.
- `Soron ñan xawa tini an da nwujamu, xa nñinme ma xawa tini du da nwujamu`.
- `Sere d'i faaba taaxu bere baane kanma, ken lanti an faaba ñaana njoota`.

Le lot culturel de 36 proverbes, 3 devinettes et 2 expressions a des audios validés, mais les textes des devinettes doivent être validés séparément. La devinette/proverbe autour de `futten` reste à contrôler.

### Lot 01 — collecte de 100 phrases françaises

Le lot `SNG-PH-001` à `SNG-PH-100` contient 100 prompts français de collecte (salutations, famille, déplacements, marché, travail, météo, vie sociale). Dans l'état récupéré : **0 formulation soninkée validée, 0 audio validé**. Les lignes 51–75 sont donc des prompts français, pas un lot de mots soninkés.

## 7. Candidats documentaires et formes à vérifier

Les formes suivantes restent candidates lorsque leur variété Gajaaga/Bakel n'est pas établie :
- `Anmiina` — Amen.
- `Annebi` — le prophète Mahomet.
- `Anniye` — souhait ; `anniya` est un renvoi documentaire, pas une normalisation automatique.
- `Araba` — mercredi.
- `Arijanna` — paradis.
- `Alikeebu` — étrier.
- `Aliyatiime` — orphelin.
- `Ala` / `Alla` — graphies à comparer ; ne pas les fusionner sans validation.
- `Alimaami` — imam / nom propre selon les sources ; garder la distinction contextuelle.

Les sources comparatives Mali, Kingi, Mauritanie et autres régions ne constituent pas automatiquement une attestation Gajaaga/Bakel. Les sources sous CC BY 4.0 restent exclues des usages interdits par les contraintes du projet ; une validation linguistique ne lève jamais une restriction de droits.

## 8. Intégration, anglais, audio et tests — critères bloquants

1. Avant de créer une ligne, comparer forme + sens au lexique central `data/source/lexique-soninke-fr-base.csv` et aux registres déjà chargés.
2. Enrichir l'entrée existante si la forme et le sens correspondent ; conserver les homonymes et sens distincts.
3. Préserver les formes séparées, attachées, avec tiret, diacritiques et tons ; aucune normalisation silencieuse.
4. Préserver les variétés régionales et la provenance exacte.
5. Les candidats documentaires restent recherchables mais ne sont pas promus sans validation adéquate.
6. Les gloses anglaises sont produites uniquement à partir du français existant, sens par sens, et marquées comme traductions de gloses ; ne pas inventer une glose française absente.
7. Aucun audio généré n'est validé sans écoute et accord explicites du référent ; ne jamais remplacer un audio validé.
8. Tests anti-doublons, tests d'import des registres, tests de conservation des statuts et tests de non-régression requis.
9. Vérifier les workflows GitHub Actions sur le dernier commit ; l'absence de check ne vaut pas réussite.
10. Pas de fusion finale ni de déploiement tant que les tests pertinents ne sont pas verts.

## 9. État de récupération

Le premier index de récupération a été fusionné via PR #361 ; ce suivi ajoute les formes récupérées après recoupement et leurs tests. Ce registre reste un index de récupération et non une preuve que chaque donnée est déjà dans Supabase, dans l'index RAG ou dans le lexique actif. Les dossiers #324/#326/#328/#330 et les lots #339/#358/#359 déjà fusionnés restent la source de vérité pour leurs périmètres. Les PR #355 et #360 sont encore à traiter ; les 757 gloses anglaises du lot 27 et la forme `Tinte` sans glose française sont des points bloquants identifiés.

La récupération des conversations n'est pas encore exhaustive : les résumés ne restituent pas tous les messages sources mot à mot. Les formes dont le contexte manque restent explicitement marquées à récupérer plutôt que complétées par conjecture.

## 12. Intégration des corrections directement confirmées — PR #366

Les formes et sens suivants sont intégrés au registre lexical central avec provenance de validation utilisateur et gloses anglaises dérivées des gloses françaises :

- `xude` = « ver » au sens général ; distinct de `dugunoxo`.
- `dugunoxo` = « ver de terre utilisé comme appât pour pêcher les poissons » ; sens précis conservé séparément de `xude`.
- `bante` = « absent » ; conservé en homonymie de l'entrée verbale `bante` = « absenter », avec catégorie grammaticale à préciser.
- `bala` / `bara` = forme liée/variante verbale « refuser » ; l'entrée `bala` = « être coincé » reste distincte.
- `balaaxu` = « refus » (nom), distinct de l'entrée existante « absence ».
- `bentu` = « casser, rompre » ; statut mis à jour selon la confirmation directe du référent.
- `Ni xutu jara` = « je me venge » ; graphie et traduction conservées exactement.
- `xoso2` conserve le sens documentaire « vaincre », mais le référent confirme « casser, briser, se casser, se briser » ; le sens « vaincre » reste explicitement à vérifier.
- `xoso3` = « mois, lune », à part des deux emplois verbaux `xoso1` et `xoso2`. La provenance du lot 22 et les 200 audios confirmés (199 du lot 22 + `ra` du lot 23) sont conservés.
- `tooxe` reste « mal / douleur » et n'est pas réinterprété comme poisson ou poison.

Les entrées homonymes ne sont pas fusionnées par simple identité de graphie. Les gloses anglaises sont des traductions des gloses françaises, pas des validations linguistiques supplémentaires.
