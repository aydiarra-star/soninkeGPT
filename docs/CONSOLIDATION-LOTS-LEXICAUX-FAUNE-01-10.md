# Consolidation documentaire — lots lexicaux faune, élevage, chasse, pêche et agriculture (01–10)

**Date :** 31 décembre 2026  
**Périmètre :** récupération et indexation des lots étudiés dans les échanges et dans le dépôt.  
**Statut de ce document :** index documentaire et inventaire de travail ; il ne constitue pas une validation lexicale ni une autorisation d'injecter les formes dans le RAG de production.

## 1. Règles de consolidation

- Les lots 01–03 possèdent déjà des tableaux de 100 notions chacun, leurs rapports, variantes, notions non résolues et scripts reproductibles dans `research/lexicon/fauna/`. Ils ne sont pas recopiés ici.
- Les lots 04–10 ci-dessous récupèrent les thèmes et formes apparus dans les échanges des 30–31 décembre 2026. Ces échanges n'ont pas tous été réaudités sur les sources primaires : **toutes les formes citées dans ces sections restent des pistes à vérifier**, même lorsqu'une réponse antérieure les présentait avec une traduction.
- Une mention « Girier / Tumuj(a) » ou « CNRS » dans les échanges antérieurs est une attribution documentaire à recontrôler ; elle ne prouve pas l'usage au Gajaaga/Bakel.
- Conserver les graphies, diacritiques, tons, espaces, formes composées, homonymes, sens et variantes séparément. Ne pas normaliser ou fusionner par ressemblance.
- La norme de travail du référent privilégie le soninké du Sénégal avec **ñ** et **ŋ**. Les graphies des sources doivent néanmoins être conservées dans les champs de provenance.
- Les traductions anglaises de travail ne sont pas des validations indépendantes.
- Aucune phrase soninkée ne doit être fabriquée à partir de mots isolés.
- Aucune nouvelle entrée issue des lots 04–10 n'est promue au lexique officiel par ce document.
- Les sources et provenances restent internes à la traçabilité et ne doivent jamais être exposées dans les réponses publiques de SoninkeGPT.
- Aucun audio n'est créé, remplacé ou associé par ce travail documentaire.

## 2. Index maître des lots

| Lot | Domaine | État dans le dépôt | Relation / précaution |
|---|---|---|---|
| 01 | Animaux domestiques et élevage — 100 notions | Archivé dans `research/lexicon/fauna/` ; PR #391 fusionnée | Rapport et CSV audités ; non prêt pour promotion automatique. |
| 02 | Insectes, arachnides et petites créatures — 100 notions | Archivé dans `research/lexicon/fauna/` ; PR #391 fusionnée | Recoupe le lot 04 ; conserver les statuts du tableau original. |
| 03 | Oiseaux et espèces aviaires — 100 notions | Archivé dans `research/lexicon/fauna/` ; PR #391 fusionnée | Rapport complémentaire sur les corrections Girier ; ne pas confondre oiseau et chauve-souris. |
| 04 | Insectes et petits animaux | Récupéré ici comme index thématique exploratoire | Recoupe largement le lot 02 ; pas un nouveau lot de 100 notions. |
| 05 | Animaux des habitations, concessions, greniers et jardins | Récupéré ici comme index thématique exploratoire | Recoupe les lots 01 et 02 ; plusieurs formes ont des sens concurrents selon les sources. |
| 06 | Mammifères sauvages et grands animaux | Récupéré ici comme index thématique exploratoire | Les formes doivent être réexaminées sur sources primaires et auprès de locuteurs du Gajaaga. |
| 07 | Reptiles, serpents, tortues et amphibiens | Récupéré ici comme index thématique exploratoire | Les identifications zoologiques françaises ne suffisent pas à établir les noms soninkés. |
| 08 | Chasse, pêche et relations humains–animaux | Récupéré ici comme index thématique exploratoire | Distinguer Gajaaga, Kingi, Tumuj(a), CNRS et glossaires communautaires. |
| 09 | Élevage et pastoralisme | Récupéré ici comme index thématique exploratoire | Recoupe le lot 01 ; vérifier les termes de sexe, âge, races et métiers. |
| 10 | Agriculture, cultures et relations avec l'élevage | Déjà largement couvert par les dossiers ethnobotaniques et le registre central ; indexé ici | Ne pas recopier les données déjà présentes dans les dossiers AG–AK et les registres de 2026-12-27. |

## 3. Lots 01–03 — archives de référence déjà intégrées

Les trois lots archivés représentent **300 notions françaises étudiées** (100 par lot), avec des CSV principaux, rapports, variantes, notions non résolues, scripts d'extraction/build et contrôles d'intégrité.

Fichiers de référence :
- `research/lexicon/fauna/lot01_animaux_elevage_100.csv`
- `research/lexicon/fauna/lot01_animaux_elevage_rapport.md`
- `research/lexicon/fauna/lot01_animaux_elevage_variantes.csv`
- `research/lexicon/fauna/lot01_animaux_elevage_non_resolus.csv`
- `research/lexicon/fauna/lot02_insectes_100.csv`
- `research/lexicon/fauna/lot02_insectes_rapport.md`
- `research/lexicon/fauna/lot02_insectes_variantes.csv`
- `research/lexicon/fauna/lot02_insectes_non_resolus.csv`
- `research/lexicon/fauna/lot03_oiseaux_100.csv`
- `research/lexicon/fauna/lot03_oiseaux_rapport.md`
- `research/lexicon/fauna/lot03_oiseaux_variantes.csv`
- `research/lexicon/fauna/lot03_oiseaux_non_resolus.csv`
- `research/lexicon/fauna/lot03_corrections_documentaires_girier.md`
- `research/lexicon/fauna/verifier_rapports.py`
- `research/lexicon/fauna/test_regression_rapports.py`

Leur archivage documentaire a été fusionné par la PR #391. Cette fusion n'a pas promu les notions au lexique officiel et n'a modifié aucun audio validé.

## 4. Lot 04 — Insectes et petits animaux : récupération des échanges

Formes rapportées dans les échanges, à vérifier individuellement et à comparer avec le CSV complet du lot 02 :

- `Fuune` — insecte (terme générique rapporté).
- `Moodillenme` — papillon.
- `Deemuune` — éphémère (?) ; identification incertaine.
- `Buure` — criquet.
- `Duune` — pou.
- `Felu` — puce.
- `Xiñinxiña` — punaise.
- `Suwaane`, `Siyane` — mouche.
- `Jaame` — guêpe.
- `Bununbunna` — guêpe maçonne.
- `Boroxonille` — fourmi.
- `Xingine` — fourmi rouge.
- `Xaase` — termite.
- `Tungura` — termitière.
- `Xuude` — chenille / ver selon les ressources ; ne pas confondre avec `dugunoxo`, sens spécialisé directement confirmé par le référent comme ver de terre utilisé comme appât.
- `Ñiini-miselle` — ver de terre (attribution antérieure à vérifier).
- `Tugunuuñe` — mille-pattes.
- `Suturan-fuune` — cafard.
- `Tulle` — abeille (témoignage rapporté, à vérifier).
- `Yaage` — miel (témoignage rapporté, à vérifier).

Formes comparatives conservées sans fusion :
- `silime` — moustique (source comparative signalée).
- `hùuñê` — insecte (transcription Kingi / Creissels signalée).
- `hìitê` — teigne (transcription Kingi signalée).

Autres petites créatures, à classer séparément des insectes :
- `Sanbamiraana` — araignée.
- `Ñanto` — scorpion.
- `Tanboxodoone` — escargot.
- `Ñange` — caméléon.
- `Fantanme` — crapaud.
- `Jala` — grenouille.

**Action :** comparer chaque forme avec le lot 02, le registre central et les attestations directes ; ne pas créer de doublons. Les exemples « invasion de criquets », « chenilles sur les feuilles », « termites dans un champ » et « fourmis transportant des graines » restent des thèmes d'élicitation, pas des traductions soninkées attestées.

## 5. Lot 05 — Animaux des habitations, concessions, greniers et jardins

Formes rapportées dans les échanges, avec divergences à préserver :

| Forme | Glose de travail | Point de contrôle |
|---|---|---|
| `Ñiñe` | souris | Girier rapporté ; comparer aux sources Gajaaga. |
| `Gaja` | rat chez une source ; souris dans une autre | Collision de sens explicite ; ne pas arbitrer ni fusionner. |
| `Guwaane` | rat palmiste / écureuil | Identification française à préciser. |
| `Kippu` | chauve-souris | Comparer avec `kerefuune`. |
| `kerefuune` | chauve-souris | Source Andu-Xara rapportée. |
| `Sagalanme` | porc-épic | Forme à comparer au lot 06. |
| `Malla`, `samaqge` | serpent | Comparer aux formes CNRS et au lot 07. |
| `Daminane` | python | Attribution Tumuj(a) rapportée ; à vérifier. |
| `Leele` | tortue d'eau | Recoupe le lot 07. |
| `Kuuña`, `kundiine` | tortue terrestre | Variantes à vérifier ; ne pas fusionner automatiquement. |
| `Fantanme` | crapaud | Recoupe le lot 07. |
| `Jala` | grenouille | Recoupe le lot 07. |
| `Ñange` | caméléon | Recoupe le lot 07. |
| `Xaana` | iguane (identification ancienne) | Identification zoologique à contrôler. |
| `Kuuto` | varan | Attribution Tumuj(a) rapportée ; à vérifier. |
| `Sanbamiraana` | araignée | Recoupe le lot 04. |
| `Ñanto` | scorpion | Recoupe le lot 04. |
| `Tanboxodoone` | escargot | Recoupe le lot 04. |

Les animaux domestiques déjà présents dans le corpus — notamment chien, chat, poule, cheval, chèvre et bovins — doivent être retrouvés par identifiant lexical avant toute nouvelle proposition. Les thèmes « souris dans la maison », « rat dans le grenier », « serpent sous une pierre » et « chat qui chasse les souris » sont des questions de collecte, pas des exemples soninkés validés.

## 6. Lot 06 — Mammifères sauvages et grands animaux

Formes rapportées dans les échanges et à réexaminer. Plusieurs attributions ont été associées à des sources comparatives ou à des témoignages, sans audit primaire complet dans le cadre de cette consolidation.

### 6.1 Prédateurs et carnivores
- Lion : `Jarinte`, `Djerinte`.
- Hyène : `Turune`, `Turunŋe`, `Tournghe`.
- Chacal : `Tuune`.
- Renard : `Boyinaajo`, `Boyinaare`.
- Panthère : `Jaagabe`.
- Chat sauvage : `Ñunqume`, `ɲogose` (formes comparatives signalées).

### 6.2 Herbivores et grands mammifères
- Lièvre / lapin : `Kandjaane`, `Kanjagane`, `kañàŋàané` — formes à comparer, sans fusion.
- Rat palmiste / écureuil : `Guwaane`.
- Singe : `Fune`.
- Singe rouge : `Saalunfune`.
- Singe vert : `Xoɲaane`.
- Céphalophe : `Jabaane`.
- Céphalophe à crinière : `Boloone`.
- Biche (espèce à préciser) : `Siine`.
- Biche à taches blanches : `Xeera`.
- Antilope : `Dagare`.
- Antilope à cornes recourbées : `nase`.
- Buffle : `Xiiye`.
- Éléphant : `Tuure`.
- Hippopotame : `Yingaame`, `Wungaame`, `Yungaame`.
- Porc-épic : `Sagalanme`.
- Girafe : `Tibille`, `gundun-ñogome`.
- Zèbre : `gundun-fare`.
- Phacochère / cochon (identification à préciser) : `Farin-gijje`.
- Rhinocéros : `Karakataane`.
- Gorille / chimpanzé : `Deemo`, `Deemu` — identifications anciennes incertaines.

### 6.3 Précautions
- `Kandjaane`, `Kanjagane` et `kañàŋàané` ne sont pas une seule entrée validée.
- Les formes de hyène doivent rester distinctes tant que les transcriptions et variétés ne sont pas comparées.
- Les noms français « biche », « antilope », « singe rouge », « singe vert » et les espèces de grands mammifères doivent être identifiés avec précision ; une traduction zoologique approximative ne permet pas de choisir une espèce.
- Ne pas attribuer une forme Gajaaga à partir d'une source Tumuj(a), Kingi, Mali ou Mauritanie sans attestation locale.

## 7. Lot 07 — Reptiles, serpents, tortues et amphibiens

Formes récupérées des échanges, sans validation Gajaaga :

| Domaine | Formes | Glose de travail / réserve |
|---|---|---|
| Serpents | `samaqge`, `Malla`, `sámáqqè` | Serpent ; graphies/transcriptions à préserver. |
| Python / boa | `Daminane`, `daaminanŋe` | Python ou boa selon la ressource ; ne pas rendre synonymes. |
| Vipère | `kooso`, `kososo` | Attribution comparative à confirmer. |
| Tortue aquatique | `Leele` | Forme rapportée ; vérifier au Gajaaga. |
| Tortue terrestre | `Kuuña`, `kundiine` | Variantes à vérifier. |
| Caméléon | `Ñange` | Recoupement documentaire rapporté ; source exacte à contrôler. |
| Iguane | `Xaana` | Identification ancienne à contrôler. |
| Varan | `Kuuto` | Attribution Tumuj(a) rapportée. |
| Crapaud / grenouille | `Fantanme`, `Jala`, `fantanŋe`, `fantanjalla` | Catégories et variantes à arbitrer. |
| Escargot | `Tanboxodoone` | Mollusque, pas reptile. |
| Scorpion | `Ñanto` | Arachnide, pas reptile. |
| Araignée | `Sanbamiraana` | Arachnide, pas reptile. |

**Sécurité et précision zoologique :** les noms « cobra », « vipère », « python », « boa » et « serpent venimeux » ne sont pas interchangeables. Aucun nom d'espèce ni conseil d'identification dangereuse ne doit être déduit d'une glose approximative.

## 8. Lot 08 — Chasse, pêche et relations humains–animaux

Formes verbales et nominales signalées dans les échanges. Les transcriptions tonales sont conservées lorsqu'elles étaient fournies :

| Forme | Sens de travail | Attribution rapportée |
|---|---|---|
| `tógí` | chasser du gibier | Lexique verbal CNRS signalé |
| `tángí` | pêcher / être pêché | Ressource Kingi signalée |
| `gori` | pêcher à la ligne | Glossaire Soninkara signalé |
| `kàrí` | tuer | Lexique verbal CNRS signalé |
| `rágà` | attraper | Girier signalé |
| `jáabá` | creuser | Lexique verbal CNRS signalé |
| `qínì` | nager | Lexique verbal CNRS signalé |
| `mùgú` | entendre | Lexique verbal CNRS signalé |
| `ŋàrí` | voir | Lexique verbal CNRS signalé |
| `káccè` | corde | Lexique nominal CNRS signalé |
| `gùmâ` | bâton | Lexique nominal CNRS signalé |
| `hàtê` | peau | Lexique nominal CNRS signalé |
| `tíyè` | viande | Lexique nominal CNRS signalé |
| `hòrê` | sang | Lexique nominal CNRS signalé |
| `qóttè` | os | Lexique nominal CNRS signalé |
| `ñéxè` | poisson | Lexique nominal CNRS signalé |
| `jî` | eau | Lexique nominal CNRS signalé |
| `hànŋê` | fleuve | Lexique nominal CNRS signalé |
| `lànbê` | rivière | Lexique nominal CNRS signalé |
| `tàngaanà` | pêcheur | Exemple linguistique signalé ; région/contexte à préciser |

Ces formes doivent être comparées aux entrées existantes du corpus, notamment aux verbes déjà documentés et aux dossiers poissons/pêche du 27 décembre. Les noms de filets, nasses, harpons, pièges, arcs, flèches et métiers spécialisés ne sont pas établis par la seule présence des noms génériques « corde » ou « bâton ».

Les phrases françaises « le chasseur suit les traces », « le pêcheur lance son filet », « le poisson est pris dans la nasse » et « le poisson est fumé » restent des questions de collecte. Aucune traduction soninkée n'est créée ici.

## 9. Lot 09 — Élevage et pastoralisme

Ce thème recoupe directement le lot 01 déjà archivé. Les formes suivantes sont récupérées des échanges et doivent être comparées aux CSV et au lexique central avant tout ajout :

### 9.1 Bovins
- `Na`, `Na-yaxare`, `Gunbo`, `Sene`, `Yeere`, `Nallenme`.

### 9.2 Ovins et caprins
- `Jaaxe`, `Jaaxandige`, `Jaxa-yaxare`, `Jaxallenme`.
- `Sugo`, `Sugundige`, `Sugu-yaxare`, `Sugullenme`.

### 9.3 Équidés et camélidés
- `Si`, `Si-yugo`, `Si-yaxare`, `Sillenme`.
- `Fare`, `Faare`, `Hare` — ne pas confondre les sens ni les graphies.
- `Ñogome`, `ɲogome`, `Êògòme` — formes et régions à comparer.

### 9.4 Activités et environnement pastoral
- `xamu` — traire, forme à contrôler dans l'étude de Bakel et dans le lot 01.
- `Galle` — enclos (glossaire communautaire signalé).
- `Laafe` — empreinte / trace de pas (source comparative malienne signalée).
- `senke` — animal castré (source comparative signalée).

Les catégories « taureau », « bœuf », « génisse », « veau », « bélier », « brebis », « agneau », « bouc », « chevreau », « étalon », « jument » et « poulain » doivent être contrôlées une à une. Ne pas déduire une règle de dérivation des noms de petits ou de sexe. Distinguer validation lexicale, validation de la glose et validation audio.

Les thèmes « abreuvement », « pâturage », « fumier », « transhumance », « maladies », « reproduction », « perte du troupeau » et « protection des cultures » sont des axes de collecte. Ils ne constituent pas encore des expressions soninkées validées.

## 10. Lot 10 — Agriculture et relations entre cultures et élevage

Ce thème est déjà largement représenté dans les dossiers documentaires fusionnés et dans les registres du 27 décembre 2026. Les formes ci-dessous sont un index de recherche, pas une nouvelle importation :

- Cultures : `yille`, `maaro`, `makka`, `tiga`, `molle`, `jaaje`, `jaxataɲɲe`, `basalle`, `jaba`.
- Variétés de fonio du Gajaaga : `binne`, `dura`, `gajane` — conserver les formes et leur contexte régional tels qu'ils sont documentés.
- Travail agricole : `soxo`, `soxe`, `soxaana`, `soxante`, `gooli`, `saxaade`, `dibonŋe`, `sewuta` — formes comparatives/ethnographiques à contrôler.
- Terres de décrue : `Folo` / `Foolo`, `Dunde`, `Gaale` — provenance locale et emprunts à distinguer.
- Expressions de récolte déjà rapportées dans les dossiers ethnobotaniques : `jaaji kateye`, `yilli kateye`, `jongon kareye`, `kese fateye`, `dere fateye`, `fa yangandi`, `kotolle bagande`, `segere`, `yaare`.

Ne pas recopier ces formes dans un nouveau CSV : comparer d'abord les documents existants, notamment les deux dossiers ethnobotaniques ci-dessous et les registres de candidats/attestations déjà intégrés au référentiel central.

## 11. Dossiers existants à réutiliser — ne pas recommencer

### 11.1 Botanique, champs et plantes
- `docs/GROUPE-LEXICAL-ARBRES-CHAMPS.md` — dossier de recherche volumineux sur les champs, arbres, végétation, fruits, légumes, poissons et animaux.
- `docs/GROUPES-LEXICAUX-ETHNOBOTANIQUE-FAUNE-PECHE-ENCENS.md` — dossier de consolidation végétation, agriculture, faune, pêche et encens.
- Les dossiers historiques AG–AK mentionnés dans les travaux antérieurs sont à considérer comme déjà récupérés dans ces archives, pas comme un nouveau lot à recréer.

### 11.2 Registres centraux déjà intégrés
- `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv` — 434 lignes documentaires.
- `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv` — 41 attestations.
- `docs/REGISTRE-RECUPERATION-CONVERSATIONS-2026-12-27.md` — registre maître des formes, corrections, homonymes et statuts.

La PR #326 a intégré au référentiel central les 475 identifiants de ces deux registres : 428 enregistrements documentaires/attestations ajoutés et 47 rattachements à des entrées existantes. Les formes non validées y restent identifiées comme candidates ; les attestations directes validées restent séparées des deux éléments encore à vérifier/clarifier. La PR #363 a complété le registre maître et ajouté des tests de non-régression.

## 12. Décision d'intégration dans SoninkeGPT

Ce travail est une **consolidation documentaire additive** :
1. Les lots 01–03 restent dans leurs archives CSV/rapports/scripts déjà fusionnées.
2. Les dossiers botaniques AG–AK, hydrologie, pêche et les registres de 434 + 41 lignes restent les références existantes ; aucun doublon n'est créé.
3. Les lots 04–10 sont ici rattachés au registre documentaire avec leurs recouvrements et incertitudes.
4. **Aucune forme des lots 04–10 n'est automatiquement ajoutée au lexique de production, au RAG actif ou aux index de réponse.**
5. Une promotion ultérieure exige une fiche source contrôlée, la région/variété, une glose française stable, une traduction anglaise vérifiée, le contrôle des homonymes/doublons et un statut linguistique explicite.
6. Une validation audio est une opération distincte : aucun WAV existant validé ne doit être modifié ; aucun audio nouveau ne doit être intégré avant écoute et validation explicites du référent.
7. Les sources restent internes et ne doivent pas apparaître dans les réponses publiques.

## 13. Prochaine séquence de travail recommandée

- Rapprocher les formes des lots 04–07 des trois CSV déjà audités et des registres centraux ; produire une table de correspondance par identifiant, sans écrasement.
- Revoir les attributions Girier/Tumuj(a), Kingi, CNRS et glossaires communautaires dans les sources primaires.
- Prioriser les formes directement confirmées par le référent pour le Gajaaga/Bakel.
- Compléter les traductions anglaises depuis les gloses françaises validées avant toute proposition d'intégration active.
- Traiter les expressions, les cris, les traces, les habitats et les techniques comme une collecte distincte ; ne pas fabriquer de phrases.
- Préserver les données existantes et les audios validés ; tests verts requis avant toute fusion.
