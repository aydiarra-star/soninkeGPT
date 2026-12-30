# Réconciliation du lot L57-L70 avec le lexique actif

Date : 19 décembre 2026  
Branche : `chore/tri-lot-lexical-2026-12-18`  
Périmètre : `data/candidates/lot-l57-l70-2026-12-19.csv` comparé à `data/source/lexique-soninke-fr-base.csv`.

## 1. Résultat du rapprochement exact

- Registre candidat : **138 lignes**, toutes marquées `valide_par_referent`.
- Lexique actif examiné : **5 570 lignes**.
- Correspondances exactes de forme principale après normalisation NFC et casse : **88**.
- Absence de correspondance exacte de forme principale : **50**.

Une correspondance de forme n'est pas une preuve d'identité sémantique. Les gloses, catégories, exemples, variantes et notes doivent être comparés avant toute opération sur le lexique actif. Ce rapport ne modifie ni le lexique actif, ni la grammaire, ni les fichiers audio.

## 2. Correspondances exactes nécessitant une attention sémantique

| Forme | Fiche active | Apport validé du référent | Traitement recommandé |
|---|---|---|---|
| `barama` | SNK-LEX-0384 : « blesser gravement / marmite / faire les louanges », catégorie verbe | « marmite », nom | Conserver la fiche nominale comme sens nominal distinct ; corriger/clarifier la catégorisation seulement après examen de la structure multi-sens. |
| `texu` | SNK-LEX-4749 : « tousser / la toux », catégorie nom, variante `toxu` | « tousser », verbe | Séparer explicitement l'emploi verbal de l'emploi nominal « toux » ; ne pas laisser la catégorie nom absorber le verbe. |
| `betu` | SNK-LEX-0256 : « complètement rempli ; tailler, couper » | « suivre » ; `Allah betu` = croire en Allah ; `Na betu` = je te suis | Sens supplémentaire à traiter comme homonymie ou polysémie distincte, sans écraser les sens actifs. |
| `boore` | SNK-LEX-0560 : « tourterelle, pigeon », nom | « se déshabiller », verbe | Conserver deux entrées/sens distincts ; ne pas transformer le nom d'oiseau en verbe. |
| `jakka` | SNK-LEX-2675 : « donner la dîme / dîme » | « charognard » | Homonymie potentielle explicitement signalée par le référent ; conserver séparément. |
| `ti` | SNK-LEX-0877 : « dire », verbe | « avec » instrumental | Traiter comme emploi grammatical distinct à documenter, pas comme simple extension de « dire ». |
| `xa` | SNK-GRM-0011 : « vous », pronom | « mais, alors » | Distinguer la fonction pronominale de la fonction connective/discursive. |
| `jaabe` | SNK-LEX-2609 : « Diabé », nom propre | « parole d'un marabout », terme de respect | Ne pas assimiler le terme honorifique au nom propre ; vérifier graphie, usage et exemples. |
| `yitte` | SNK-LEX-0708 : « arbre, médicament », nom | deux validations distinctes : arbre et médicament | Le référent confirme les deux sens. Garder les deux acceptions explicites ; ne pas en supprimer une ni inventer deux graphies. |
| `tooxe` | SNK-LEX-4837 : « venin, poison, douleur / nervosité, chagrin, goût fort » | « venin ; poisson » | Sens « poisson » supplémentaire à vérifier au niveau de la fiche ; ne pas l'ajouter silencieusement à la glose existante. |
| `jinme` | SNK-LEX-2817 : « cigogne » | « oiseau échassier » | La glose du référent est plus large. Conserver l'information sans remplacer automatiquement la définition plus spécifique. |
| `bula` | SNK-LEX-0594 : bleu, poudre bleue, titre honorifique | « bleu » | Sens de base compatible ; garder les autres sens actifs. |
| `banna` | SNK-LEX-0364 : « riche / homme riche » | « riche » | Correspondance sémantique directe. |
| `haawa` | SNK-LEX-2534 : « Eve », nom propre | « Ève » | Correspondance de nom propre ; harmonisation typographique possible, sans changement de forme non justifié. |
| `jaate` | SNK-LEX-0797 : « compter », verbe | « calcul », nom | Relation dérivationnelle possible, mais catégorie et sens ne sont pas identiques ; conserver la distinction tant qu'elle n'est pas documentée. |
| `toora` | SNK-LEX-4835 : « mal, misère, souffrance, problème » | « peine, gêne » | Extension de glose plausible ; vérifier l'emploi précis avant fusion de formulations. |
| `tanpi` | SNK-LEX-4670 : « être fatigué » | « se fatiguer » et « être fatigué » confirmés | Compléter l'information aspectuelle/valentielle sans créer deux entrées automatiquement. |
| `banbu` | SNK-LEX-0351 : « porter sur le dos » | « porter un enfant sur le dos, bercer » | Ajouter le second emploi uniquement après conservation des exemples et de la distinction d'usage. |
| `bange` | SNK-LEX-0361 : « apparaître, naître, être publié, être né » | « naître, éclater, créer » | « créer » et « éclater » sont des apports du référent ; les conserver comme sens à documenter. |
| `bagandi` | SNK-LEX-0324 : « enlever, sorti, faire », variante `bugandi` | « engendrer, aider à mettre bas, sortir, faire sortir » ; exemple fourni | La fiche active est polysémique et sa glose est peu précise. Préserver l'exemple `A bagandi sella` = « Fais-le sortir dehors ». |
| `buusu` | SNK-LEX-0271 : « brûler légèrement ; retirer » | deux fiches candidates validées : « tirer vers dehors » et « effeuiller/récolter les feuilles » | Examiner si les deux emplois se rattachent à « retirer » ou exigent des sous-sens distincts ; ne pas les réduire à « reprendre ». |
| `toxo` | SNK-LEX-0710 : « nom individuel » | « nom individuel » | Correspondance directe ; `toxono` reste une autre forme et un autre candidat (« laisser »). |

Autres correspondances exactes dont les gloses sont globalement compatibles : `taane`, `taaxaade`, `taballe`, `baafe`, `bendi`, `bunne`, `bera`, `yokke`, `buna`, `jooxe`, `taga`, `tangi`, `tere`, `terinka`, `texi`, `tirindi`, `toni`, `tooro`, `tu`, `xanta`, `xanu`, `xara`, `xobo`, `bagu`, `bosi`, `bulu`, `bunu`, `jaabi`, `jaara`, `jaga`, `janba`, `jimi`, `joxu`, `toge`, `yinte`, `benne`, `badaane`, `tanbaxodoone`, `tanxulle`, `bakkaane`, `tiide`, `xame`, `xande`, `tamare`, `xote`, `xoore`, `banbuxu`, `tana`, `baane`, `iyo`, `barisa`, `abada`, `gabe`, `baasu`, `baaye`, `taata`, `haawa`, `xarallenma`, `yiraame`, `tonge` et `yirigi`. La compatibilité générale ne dispense pas de garder les catégories et les sens actifs.

## 3. Formes candidates retrouvées comme variantes d'une forme active

| Candidate | Forme principale active | Sens actif | Décision prudente |
|---|---|---|---|
| `jonge` | `jonga` (SNK-LEX-2850) | toit en paille, dais | Variante déjà déclarée dans le lexique ; contrôler si le sens « toit » correspond exactement. |
| `tawo` | `tewo` (SNK-LEX-4740) | avoir chaud, être chaud | Variante déjà déclarée ; le référent confirme le même emploi, sans créer une distinction artificielle. |
| `jewo` | `jawo` (SNK-LEX-2743) | être rapide, agile, se dépêcher | Variante déjà déclarée ; rapprochement fort. |
| `xume` | `xoume` (SNK-LEX-0289) | joue | Variante déjà déclarée ; correspondance sémantique directe. |
| `xanne` | `xanné` (SNK-LEX-0293) | cou | Variante déjà déclarée ; le référent valide aussi voix, langage et langue. |
| `xanma` | `kanma` (SNK-LEX-3019) | dessus, sur | Variante déjà déclarée ; correspondance sémantique directe. |
| `yo` | `yobo` (SNK-LEX-5527) | oui | Variante déjà déclarée ; correspondance sémantique directe. |

Une variante déclarée n'est pas une raison pour supprimer la graphie fournie par le référent. Il faut préserver les formes et leur provenance, puis vérifier les conventions orthographiques du projet.

## 4. Rapprochements orthographiques à examiner (non assimilés automatiquement)

Les rapprochements suivants ressortent de la comparaison des formes et des gloses. Ils ne constituent pas une validation de variante :

| Candidate | Entrée proche | Sens comparé | Observation |
|---|---|---|---|
| `bundanne` | `bundanŋe` (SNK-LEX-0605) | arc / arc | Très proche graphiquement et même glose ; examiner notamment la graphie `ŋ`. |
| `xarallenme` | `xarallenma` (SNK-LEX-5139) | apprenti, élève / étudiant, disciple | Rapprochement fort ; le référent a confirmé « apprenti, élève ». Ne pas remplacer une graphie par l'autre sans décision orthographique. |
| `jigijappe` | `jigijapa` et `jigijape` (SNK-LEX-2794/2796) | bégayer / fait de bégayer | Famille lexicale très proche ; vérifier la forme exacte et la catégorie. |
| `joppa` | `jopa` (SNK-LEX-2873) | commencer / commencer | Rapprochement fort, mais le référent demande de conserver `joppa` et `joppe` comme deux formes distinctes. |
| `aaxi` | `waaxi` (SNK-LEX-4942) et `waxi` (SNK-LEX-0873) | frères et sœurs / frère, parent proche | Proximité de forme et de sens ; vérifier l'initiale, sans normalisation automatique. |
| `yaxi` | `yexi` (SNK-LEX-0072) | marié(e) / marier | Relation possible entre état et action, pas une équivalence prouvée. |
| `jonke` | `jonko` (SNK-LEX-2855) | prix / prix, valeur | Rapprochement fort ; vérifier la finale et la graphie de référence. |
| `hadama` | `Haadama` (SNK-LEX-2528) | Adam / Adam | Écart de longueur vocalique et de casse à examiner. |
| `xaranne` | `xaranŋe` (SNK-LEX-5143) | étude, leçon / lecture, étude, enseignement | Rapprochement sémantique fort, graphie différente à préserver jusqu'à validation. |
| `xarannaana` | `xaranŋaana` (SNK-LEX-5142) | étudiant / celui qui apprend | Rapprochement fort, notamment autour de `ŋ`. |
| `xarawunde` | `xaranŋunde` (SNK-LEX-5145) | enseignant / enseignement | Proximité morphologique, mais le sens actif est « enseignement » et non « enseignant ». |
| `gacce` | `gace` (SNK-LEX-2282) | honte / honte, déshonneur | Rapprochement très fort ; vérifier la consonne géminée. |
| `gaga` | `gage` (SNK-LEX-0179) | vendre / vendre | Le lexique contient une forme proche `gage` avec le sens « vendre » ; ne pas confondre avec la forme validée `gaga`. Comparaison phonologique/graphique requise. |
| `bucce` | `bucine` (SNK-LEX-0264) | jeune / petit, peu ; jeune | Rapprochement sémantique possible, mais graphies non identiques. `buccene` est une autre forme candidate validée. |
| `jin-xulle` | `jinme` (SNK-LEX-2817) | cigogne / cigogne | Deux formes candidates distinctes fournies par le référent ; aucune fusion. |
| `baraaje` | `baraji` / `barake` (SNK-LEX-0213/0214) | grâce divine / grâce divine, bénédiction | Rapprochement sémantique ; la forme candidate doit rester intacte. |
| `gacce` | `gace` (SNK-LEX-2282) | honte / honte | À examiner comme variante possible, sans fusion préalable. |
| `jonu` | `joŋu` (SNK-LEX-2885) | première culture / alliance, labour | Formes proches mais sens différents ; ne pas rapprocher sémantiquement sans preuve. |

La recherche de proximité orthographique est volontairement indicative. Les distances de caractères ne tiennent pas compte de la phonologie soninké et ne doivent jamais servir seules à déclarer des variantes.

## 5. Les 50 formes sans correspondance exacte

Ces formes restent des candidates distinctes dans le registre ; « sans correspondance exacte » ne signifie pas automatiquement « mot absent du fonds linguistique » :

`befe`, `buki`, `bundanne`, `jonge`, `texe` (deux emplois validés), `xarallenme`, `tawo`, `timi`, `toori`, `xamu`, `xaña`, `xayi`, `bori`, `burunjaaji`, `jewo`, `jigijappe`, `joppa`, `joppe`, `tene`, `xume`, `xanne`, `jin-xulle`, `xaye`, `xanma`, `tinne`, `yo`, `yogo`, `baawo (var. bawoni)`, `bane`, `tugume`, `aliyatiime`, `aaxi`, `yaxi`, `bucce`, `jonke`, `tone`, `baraaje`, `hadama`, `xaranne`, `xarannaana`, `xarawunde`, `teppu`, `jonu`, `gacce`, `buga`, `bexiile`, `toxono`, `gaga`, `buccene`.

## 6. Ordre de traitement recommandé

1. **Préserver les distinctions certaines** : `boore` (oiseau / se déshabiller), `jakka` (dîme / charognard), `betu` (sens actifs / suivre), `ti` (dire / avec), `xa` (vous / mais-alors), `jaabe` (nom propre / terme de respect).
2. **Résoudre les rapprochements orthographiques à fort enjeu** : `bundanne`/`bundanŋe`, `xarallenme`/`xarallenma`, `xaranne`/`xaranŋe`, `xarannaana`/`xaranŋaana`, `gacce`/`gace`, `jonke`/`jonko`.
3. **Corriger les catégories seulement après séparation des sens** : notamment `texu`, `barama`, `jaate`.
4. **Préparer ensuite un lot de propositions de promotion** : une proposition par sens/forme, avec identifiant actif ciblé, glose existante conservée, ajout proposé, catégorie, exemple et provenance.

## 7. Garde-fous

- Les 138 validations du référent portent sur les formes et gloses du lot ; elles ne valent pas autorisation de réécrire les 5 570 fiches actives.
- Aucun candidat n'est promu automatiquement.
- Ne pas supprimer, écraser ou normaliser les formes `ñ`, `ŋ`, les accents ou les variantes.
- Ne pas générer d'exemples non fournis et ne pas inventer de traduction.
- Aucun changement au lexique actif, à `data/grammaire/soninke.yaml` ou aux 577 enregistrements audio historiques.
