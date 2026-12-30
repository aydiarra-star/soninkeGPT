# LOT 3 — Oiseaux et espèces aviaires — 100 notions
## Rapport d'extraction, de recherche et d'audit (document de travail)

**Date :** 2026-12-29
**Branche :** `research/fauna-lots-01-02-03` (depuis `main` `1bbcfbf`)
**Statut :** document de base pour audit linguistique humain — **non prêt pour intégration** dans SoninkeGPT

---

## 1. Objectif

Retrouver les équivalents soninkés de 100 notions liées aux oiseaux (espèces, anatomie, habitat, alimentation,
comportements). Pour chaque notion : terme soninké, variantes, région, définition, source et niveau de confiance.
**Aucun fichier de corpus officiel n'a été modifié.**

## 2. Méthodologie

1. **Extraction automatique** via `research/lexicon/fauna/lot03_extract.py` (lecture seule, 0 modification de corpus) :
   - lexique de base `data/source/lexique-soninke-fr-base.csv` ;
   - registre faune candidats `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv` ;
   - registre d'attestations de référents (0 hit utile).
   - Match par mots entiers (`word_boundary_match`) pour les mots courts, sous-chaine pour les locutions.
   - Résultat : **133 hits dans le lexique de base, 22 dans le registre faune**.
2. **Revue manuelle** de chaque notion : filtrage des faux positifs ; distinction des polysémies rapaces
   (`janba`/`karadige` = vautour/épervier/martin-pêcheur) ; repérage des homonymes (ex. `kanpe` = aile ;
   `sopi` = picorer/piquer serpent ; `jonbo` = crête/fleur de maïs) ; exclusion des glosses zoologiques hors-sens.
3. **Attribution d'un statut** parmi les six valeurs autorisées.

3. **Normalisation orthographique (audit 2) :** les formes utilisant **ɲ** ont été converties en **ñ** (phonème palatal nasal identique, norme sénégalaise privilégiée) ; **ŋ** (eng) est conservé. Les homonymes et distinctions de sens sont préservés, aucune variante n'a été fusionnée.

4. **Refonte des scripts (audit 3) :** les six scripts sont devenus **reproductibles et sûrs** :
   - suppression des chemins absolus ; chemins relatifs calculés depuis le fichier Python (`research/lexicon/fauna/`) ;
   - les `build.py` écrivent **uniquement** dans `research/lexicon/fauna/` (livrables), avec garde-fou refusant toute écriture dans `data/`, les audios ou les autres dossiers du projet ;
   - **aucun écrasement** d'un fichier existant sans autorisation explicite (`--force`) ; mode de **vérification sans écriture** (`--check`) sur les builds ;
   - **suppression des variantes strictement redondantes** (formes identiques à la forme principale, indépendantes de la casse) — les variantes régionales/tonales distinctes sont conservées, aucun homonyme fusionné ;
   - sortie CSV en LF, byte-identique à la regénération ;
   - les **accents préexistants** sur les formes (`senè`, `bènne`, `siyánŋè`) sont **conservés** — ce sont des graphies documentées, non des marques tonales introduites par l'audit.

5. **Audit des validations linguistiques (audit 4) :** les entrées portant la mention **« validation référent — lot 27 »** ont été réexaminées.
   - La mention « lot 27 » correspond à une **validation du référent datée 2026-12-27**, enregistrée dans `data/source/lexique-soninke-fr-base.csv` avec le statut `source_externe_a_verifier;valide_par_referent` (ou `candidat_dictionnaire_a_verifier;valide_par_referent`).
   - **Distinction validation audio / linguistique :** le statut `valide_par_referent` (sans suffixe `_linguistique`) ne constitue **pas** une validation linguistique explicite — il peut recouvrir une validation audio. Seul le statut `valide_par_referent_linguistique` atteste une validation linguistique précise.
   - **Aucune source documentaire précise** (dictionnaire ou lexique citant explicitement la forme avec attestation ferme) ne justifiait le statut **ATTESTÉ DOCUMENTAIREMENT** pour ces entrées. Elles ont été **rétrogradées en CANDIDAT À VÉRIFIER** (LOT 1 : N°39 sinfare, N°44 muusine, N°49 makkaboore, N°83 nagaana, N°86 nagaani ; LOT 2 : N°1 moxaane, N°46 ñanto, N°55 ñantonsi, N°93 neenu ; LOT 3 : N°66 legano, N°77 kanpe, N°91 kanpi).
   - **Accents préexistants** (`senè`, `bènne`, `siyánŋè`, etc.) : provenance vérifiée (Halaoui 2002 ; CNRS transcription tonale ; Taine-Cheikh source régionale). **Conservés en l'état**, ni supprimés ni modifiés arbitrairement — ils sont des graphies documentées, non des marques tonales introduites par l'audit.

6. **Réexamen des ATTESTÉ DOCUMENTAIREMENT (audit 5 → audit 6) :** chaque entrée encore classée ATTESTÉ DOCUMENTAIREMENT a été auditée, puis réexaminée en audit 6.
   - **Distinction stricte** : attestation documentaire externe (dictionnaire, CNRS, Girier, Faidherbe) ≠ validation linguistique du référent ≠ validation audio ≠ présence dans le lexique.
   - **Audit 5 (historique, supersédé) :** 5 entrées rétrogradées (source = validation référent / liste référent) : LOT 1 N°85 xamu ; LOT 2 N°6 tulle, N°51 dugunoxo, N°61 Tanbaxodoone ; LOT 3 N°92 suge.
   - **Audit 6 (historique, supersédé par l’audit 7) :** les 27 ATTESTÉ conservés par l'audit 5 ont été réexaminés à l'aune des critères renforcés : **référence bibliographique complète + page/numéro d'entrée/emplacement consultable + région/parler documenté**. Une référence vague (`Dictionnaire soninké (Google Doc), sections g–k`), une source `à vérifier`, une validation référent, ou une absence du lexique **ne constitue pas une attestation documentaire**. **27 entrées rétrogradées en CANDIDAT À VÉRIFIER** ; **1 seule entrée conserve ATTESTÉ DOCUMENTAIREMENT** : LOT 3 N°52 `Dibongué` (Faidherbe, *Langues sénégalaises*, 1887, p. 141, archive.org, domaine public, région Sénégal documentée). Détail dans `ATTESTATIONS-EXAMEN.md`.
## 3. Statuts autorisés (contrôle fermé)

- `ATTESTÉ DOCUMENTAIREMENT`
- `CANDIDAT À VÉRIFIER`
- `VARIANTE RÉGIONALE`
- `À CONFIRMER AU GAJAAGA`
- `NON RÉSOLU`
- `DÉJÀ PRÉSENT DANS LE CORPUS`

## 4. Comptes de l'audit final

| Indicateur | Valeur |
|---|---|
| Nombre de notions examinées | **100** |
| Correspondances existantes (DÉJÀ PRÉSENT DANS LE CORPUS) | **4** |
| Formes attestées (ATTESTÉ DOCUMENTAIREMENT) | **0** |
| Nouvelles formes candidates (CANDIDAT À VÉRIFIER) | **39** |
| Formes à confirmer au Gajaaga (À CONFIRMER AU GAJAAGA) | **1** |
| Variantes régionales (VARIANTE RÉGIONALE) | **0** |
| Formes attestées documentairement (ATTESTÉ DOCUMENTAIREMENT) | **0** |
| Formes documentées au total (ATTESTÉ + DÉJÀ PRÉSENT) | **4** |
| Notions non résolues (NON RÉSOLU) | **56** |

Les 100 notions sont continues (1→100), sans doublon artificiel. Les quatre fichiers sont mutuellement cohérents.
**Les comptes ci-dessus correspond exactement aux CSV `lot03_oiseaux_100.csv` générés au commit audit 7.**

## 5. Distribution par bloc de notions

- **Oiseaux domestiques (1–15):** `selinŋe` (Poule, candidat); `ganma` (Coq, candidat); `selinŋe` (Poulet, candidat); `kengele` (Pintade, candidat); `Wandalle` (Canard, candidat); `xaxara` (Cane, candidat)
- **Oiseaux sauvages terrestres (16–30):** `jaxanŋoña` (Caille, candidat); `boore` (Tourterelle, candidat); `baxubaxu` (Pigeon domestique, candidat); `jaxaŋooñe` (Outarde, candidat); `firige` (Autruche, candidat); `Kanjanbare` (Calao, corpus); `karadige` (Martin-pêcheur, candidat)
- **Rapaces (31–45):** `gope` (Aigle, candidat); `goppe` (Faucon, candidat); `karadige` (Épervier, candidat); `karadige` (Vautour, candidat); `gurugute` (Hibou, candidat)
- **Oiseaux aquatiques/migrateurs (46–60):** `jitooregume` (Héron, candidat); `jenjerinxulle` (Grande aigrette, candidat); `jinme` (Cigogne, candidat); `xumaare` (Grue, candidat); `saaxulle` (Flamant rose, candidat); `Dibongué` (Pélican, candidat); `sanbatunnane` (Canard sauvage, candidat)
- **Petits oiseaux/chanteurs (61–75):** `firifiraane` (Hirondelle, candidat); `borondonyelinŋe` (Martinet, candidat); `ciloone` (Bergeronnette, candidat); `legano` (Tisserin, candidat); `Xaaxe` (Corbeau, corpus)
- **Anatomie (76–90):** `yìntê` (Plume, corpus); `kanpe` (Aile, candidat); `Soome` (Bec, candidat); `tâ` (Patte, corpus); `qoqqe` (Queue, candidat); `jonbo` (Crête, candidat); `Singe` (Barbe (ornement), candidat); `yelle` (Œuf, à confirmer); `sonka` (Nid, candidat)
- **Comportements (91–100):** `kanpi` (Voler (pour un oiseau), candidat); `suge` (Chanter, candidat); `xaru` (Crier (cri d'oiseau), candidat); `sopi` (Picorer, candidat); `xeefu` (Couver, candidat)

*Les statuts indiqués entre parenthèses sont ceux des CSV `lot03_oiseaux_100.csv` courants (audit 7).*

## 6. Sources utilisées

1. **Lexique de base** — `data/source/lexique-soninke-fr-base.csv` (Dictionnaire soninké SIL/IPS ; Dictionnaire soninké.docx /
   Google Doc ; CNRS transcription tonale ; validations de référents — lot 27 et lot L57–L70 ; lots lexicaux T–W validés
   par le référent linguistique ; glossaire_communautaire_web soninkara.com).
2. **Registre faune candidats** — `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv`.
3. **Registre d'attestations de référents** — `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv` (0 hit utile).
4. **Faidherbe (1887)** — *Langues sénégalaises* (archive.org, domaine public). Attestation historique : `Dibongué` = pélican (p. 141).
   Confidence basse, OCR à vérifier, normalisation proposée : `dibonge`.

## État final et historique des audits

**État final (audit 7, commit `d968e42`) :** les statuts des CSV `lot0X_*_100.csv`
sont les **seuls valables**. Ils sont reconcilés avec les comptes et les
distributions de la section 4 et 5. À l'état final : **0 entrée ATTESTÉ
DOCUMENTAIREMENT** dans les 3 lots (la seule entrée conservée par l'audit 6,
LOT 3 N°52 `Dibongué`, a été rétrogradée en CANDIDAT À VÉRIFIER en audit 7
car la page 141 de Faidherbe ne pouvait être examinée visuellement dans
l'environnement — graphie incertaine).

**Historique (supersédé, à ne pas considérer comme état valide) :**
- Audit 4 : rétrogradations des « validation référent — lot 27 ».
- Audit 5 : rétrogradation de 5 ATTESTÉ (source validation référent/liste référent).
- Audit 6 : rétrogradation de 27 ATTESTÉ (références vagues, sources à vérifier,
  validations référents, absence du lexique) ; conservation de Dibongué.
Ces mentions historiques sont conservées pour la traçabilité mais **ne
déterminent pas** les statuts courants. Le vérificateur `verifier_rapports.py`
contrôle que l'état final correspond exactement aux CSV.

## 7. Sources exclues

- Sources sous **CC BY 4.0**, conformément à la politique documentée (EXTERNAL-LEXICON-SOURCES.md).
- Dictionnaires génériques web sans provenance vérifiable — non retenus comme attestations.
- Toutes les sources dont la provenance/parler ne pouvait être identifié ont été exclues ou marquées `non précisé`.

## 8. Fiches de variantes et non résolus

- **`lot03_oiseaux_variantes.csv`** — 28 lignes : formes alternatives/orthographiques (ex. `kenne`/`bedere` pour pintade ;
  `goppe`/`kolice`/`luuxo` pour aigle ; `jin-xulle`/`suxunjanme` pour cigogne). **Non fusionnées** — à valider séparément.
- **`lot03_oiseaux_non_resolus.csv`** — 56 lignes : notions sans forme, avec piste d'élicitation et, le cas échéant,
  mention des faux positifs écartés.

## 9. Recommandations pour l'audit

1. **Polysémies rapaces à ne pas fondre :** `janba` et `karadige` couvrent vautour/épervier/martin-pêcheur.
   Les trois notions (30, 34, 36) portent la même forme polysémique en **CANDIDAT À VÉRIFIER** (36 vautour en CANDIDAT À VÉRIFIER
   car le sens vautour est explicite dans le dictionnaire). Les distinctions spécifiques restent à éliciter.
2. **Faux positifs documentés :** `Leelaane` (notion 84 Plumage) = oiseau au plumage noir — exclu ;
   `xaafura` (notions 63/88) = moule/coquille d'huître — exclu pour coquille d'œuf ; `kanjanbare` (notions 27/78)
   = Calao à bec rouge — exclu pour « bec ».
3. **Glosses zoologiques à étendre :** `Soome` (bec), `jonbo` (crête), `sopi` (picorer) sont polysémiques ;
   les sens spécifiques ornithologiques sont en CANDIDAT À VÉRIFIER.
4. **Identifications incertaines :** `Xaaxe` (corbeau) est explicitement marqué « identification incertaine »
   → DÉJÀ PRÉSENT DANS LE CORPUS, à confirmer localement.
5. **Ce document n'est pas prêt pour la production.** Toute intégration doit passer par un contrôle linguistique humain
   (sens exact, catégorie grammaticale, homonymes, variants orthographiques, distinction espèce/stade/sexe) avant toute fusion.

## 10. Fichiers créés (tous dans `research/lexicon/fauna/`)

| Fichier | Contenu |
|---|---|
| `lot03_oiseaux_100.csv` | Tableau principal : 100 notions, colonnes N°/Français/Soninke/Région/Définition/Source/Statut |
| `lot03_oiseaux_rapport.md` | Ce rapport d'audit |
| `lot03_oiseaux_variantes.csv` | Variantes/formes alternatives (28 lignes) |
| `lot03_oiseaux_non_resolus.csv` | Notions non résolues + pistes d'élicitation (56 lignes) |
| `research/lexicon/fauna/lot03_extract.py` | Script d'extraction (lecture seule, réutilisable) |
| `research/lexicon/fauna/lot03_build.py` | Script de génération des CSV (lecture seule, réutilisable) |

**Aucun fichier de corpus officiel (`data/`) n'a été modifié, fusionné ou supprimé.**
