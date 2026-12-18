# Audit complémentaire du lot référent — 2026-12-18

## Périmètre et méthode

Contrôle documentaire du registre `data/candidates/lot-referent-2026-12-18.csv` sur la branche de la PR #88. Le fichier contient 69 fiches candidates, numérotées `LOT18-SNK-001` à `LOT18-SNK-069`. Le présent audit ne constitue pas une validation linguistique : les gloses proviennent du lot transmis et les statuts restent `a_verifier`.

Aucune ligne du registre n'a été promue dans `data/source/lexique-soninke-fr-base.csv`. Aucune forme proche n'est déclarée variante validée sur la seule base de sa ressemblance graphique ou sémantique.

## Classement thématique et limite du registre

Le CSV conserve les 69 candidats et leurs gloses, mais la catégorie n'est pas une colonne structurée : certaines lignes portent une mention « Catégorie proposée » dans les notes, tandis que d'autres notes ont été enrichies par des rapprochements documentaires sans répéter cette étiquette. Il serait donc trompeur de publier un décompte par catégorie comme s'il était calculé de façon exhaustive et reproductible à partir du registre actuel.

Le classement thématique détaillé est conservé dans le rapport principal de tri, sections 1 à 11. Pour rendre les statistiques futures fiables, il faudra ajouter une colonne dédiée `categorie_proposee`, renseigner les 69 lignes, puis adapter le validateur pour contrôler les valeurs autorisées et la présence de chaque catégorie. D'ici là, aucune catégorie grammaticale ou sémantique définitive n'est considérée comme validée.

## Cas à arbitrer en priorité

### 1. Variantes possibles et différences phonologiques

- `saxufo` / `suxufo` : même glose « prière de nuit », mais différence vocalique ; conserver deux fiches candidates tant qu'une prononciation ou un exemple ne tranche pas.
- `nallenme` / `nanlemme` : « veau » ; variante possible, non démontrée.
- `kitti nooge` / `kittin nooge` et `kitti teye` / `kittin teye` : locutions complètes non établies ; demander des phrases naturelles prononcées, sans reconstruire la forme de liaison.
- `nuxun-yintu` / `minnaano` : deux propositions pour « moustache » ; leur équivalence n'est pas établie.
- `faaba-tugunne` / `faaba-xoore` : conserver la distinction de parenté indiquée dans les gloses (petit frère / grand frère du père).

### 2. Rapprochements avec des fiches existantes

Les rapprochements suivants doivent rester des pistes de revue, pas des fusions automatiques :

- `saayeli` avec `saaheli` (SNK-LEX-4176) : différence de graphie.
- `banboxu` avec `banboxo` et `banbuxu` (SNK-LEX-0225) : voyelle finale différente.
- `muusuune` avec `muusine` (SNK-LEX-3799) : différence vocalique.
- `bappoore` avec `bapore` / `bapoore` (SNK-LEX-0249) : gémination à vérifier.
- `tineeni` avec `tenenŋe` / `tinenŋe` (SNK-LEX-4726) : séquence vocalique et finale différentes.
- `soxuba` avec `suxuba` (SNK-LEX-0872) : voyelle initiale différente.
- `huturo` avec `futuro` (SNK-LEX-2217) : consonne initiale différente.
- `jaaranda` avec `jaarandaana` (SNK-LEX-2637) : forme courte ou lexème distinct à établir.
- `kitti nooge` : les éléments `kitte` (SNK-LEX-0756) et `nooge` (SNK-LEX-0945) existent séparément, ce qui ne valide pas automatiquement la locution.
- `denba` : le champ variantes de SNK-LEX-5471 renvoie au nom propre Yera ; cela ne prouve pas le sens ornithologique « tisserand ».

### 3. Gloses nécessitant un contexte d'emploi

- `halaki` : demander une phrase complète pour confirmer le sens et la construction « détruire par intervention divine ».
- `mange` : distinguer les deux gloses transmises (« aristocrate guerrier » et « juriste traditionnel ») par contexte, registre et éventuelle variation régionale.
- `debere` : préciser les contextes de « fétiche » et « idole » ; ne pas supposer qu'ils sont interchangeables.
- `guube` : distinguer les emplois « dévier », « tourner » et « virer » avec exemples et valence.
- `dangini` : confirmer l'emploi intransitif « passer / se passer » par une phrase.
- `faajiri` : séparer, si nécessaire, le nom de la prière et le nom du moment de l'aube par des exemples.

### 4. Graphies sans rapprochement exact confirmé

Pour les formes sans correspondance exacte principale/variante relevée dans le contrôle ciblé, maintenir la fiche candidate telle quelle et demander une attestation contextualisée. Ne pas fabriquer une forme normalisée à partir d'une entrée voisine. Cela concerne notamment `sallifana`, `sun-xaso`, `junuubu`, `soomon-fate`, `gegeeme`, `yinxotte`, `yaaxan-yinte`, `kittindoron-yugo`, `nuxunbote`, `sellinñelle`, `saxabanŋe`, `ñuriye`, `ñogome`, `seliŋe`, `jaxallenbexela`, `sellin-yaxare`, `sagalamme`, `boxonaane`, `caakuto`, `ñaala`, `nagije`, `ŋuñi`, `ñaaña`, `tebulle`, `xemecu`, `xodoone`, `haccitaare`, `taafiya`, `gondome`, `tansolle` et `segenxotte`.

## Protocole recommandé avant toute promotion

Pour chaque candidat, demander au minimum :
1. une phrase soninké complète, enregistrée ou transcrite par le référent ;
2. une traduction française de la phrase, pas seulement une glose isolée ;
3. si la forme varie, deux occurrences ou une confirmation explicite de la variante ;
4. la zone ou variété dialectale lorsque cela influence la forme ;
5. la catégorie grammaticale et, pour les verbes, la valence et les compléments possibles.

Après validation seulement : rattacher une variante à une fiche existante, créer une nouvelle fiche si le sens est distinct, ou maintenir séparément un homonyme. Ajouter ensuite des tests de recherche ciblant la forme exacte, les variantes confirmées et les sens à ne pas confondre.

## État de sécurité des données

- 69 fiches candidates conservées dans le registre séparé.
- 69 statuts `a_verifier`.
- Aucun changement au lexique actif demandé ou effectué par cet audit.
- Aucun audio existant modifié ou remplacé.
- Aucune traduction supplémentaire inventée.
- Aucun arbitrage linguistique effectué par automatisme.
