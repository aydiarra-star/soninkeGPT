# Audit complémentaire du lot référent — 2026-12-18

## Périmètre et méthode

Contrôle documentaire du registre `data/candidates/lot-referent-2026-12-18.csv` sur la branche de la PR #88. Le fichier contient 69 fiches candidates, numérotées `LOT18-SNK-001` à `LOT18-SNK-069`. Le présent audit ne constitue pas une validation linguistique : les gloses proviennent du lot transmis et les statuts restent `a_verifier`.

Aucune ligne du registre n'a été promue dans `data/source/lexique-soninke-fr-base.csv`. Aucune forme proche n'est déclarée variante validée sur la seule base de sa ressemblance graphique ou sémantique.

## Répartition thématique proposée des 69 fiches

La colonne structurée `categorie_proposee` a été ajoutée au CSV et renseignée pour les 69 fiches. Le validateur contrôle désormais que chaque ligne possède une catégorie autorisée. Ces étiquettes sont des classements de travail, non des validations grammaticales ou linguistiques.

| Catégorie proposée | Nombre |
|---|---:|
| Animal | 14 |
| Anatomie | 13 |
| Religion | 11 |
| Verbe | 5 |
| Temps | 5 |
| Expression anatomique | 4 |
| Objet / échange | 4 |
| Nature | 3 |
| Orientation | 2 |
| Personne / fonction | 2 |
| Famille | 2 |
| Salutations | 2 |
| Métier | 1 |
| Alimentation | 1 |
| **Total** | **69** |

Le reclassement de `manjare` (« cauri ») explique le passage de la catégorie animal à objet / échange : il ne s'agit pas d'une modification de sa glose ni d'une validation linguistique.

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
