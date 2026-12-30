# LOT 1 — Animaux domestiques et élevage — 100 notions
## Rapport d'extraction, de recherche et d'audit (document de travail)

**Date :** 2026-12-29
**Branche :** `research/fauna-lots-01-02-03` (depuis `main` `1bbcfbf`)
**Statut :** document de base pour audit linguistique humain — **non prêt pour intégration** dans SoninkeGPT

---

## 1. Objectif

Produire un tableau numéroté de 100 notions françaises relatives aux animaux domestiques et à l'élevage,
avec pour chaque notion une forme soninké (ou l'absence de forme), une région, une définition, une source
et un statut de fiabilité. **Aucun fichier de corpus officiel n'a été modifié** : les livrables sont des
fichiers de travail neufs.

## 2. Méthodologie

1. **Extraction automatique** via `research/lexicon/fauna/lot01_extract.py` (lecture seule, 0 modification de corpus) :
   - lexique de base `data/source/lexique-soninke-fr-base.csv` (séparateur `;`) ;
   - `data/source/definitions-redigees.csv` ;
   - registre faune candidats `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv` ;
   - registre d'attestations de référents `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv`.
   - Match par mots entiers (`word_boundary_match`) pour les mots courts, sous-chaine pour les locutions.
   - Résultat de l'extraction : **196 hits dans le lexique de base, 36 dans le registre faune, 0 dans le registre d'attestations** (les attestations utiles étaient déjà consignées dans le lexique de base).
2. **Revue manuelle** de chaque notion : filtrage des faux positifs (robes/couleurs, actions, rituels) ;
   distinction des sens (animal vs. robe vs. action) ; repérage des homonymes (ex. `sene` = bœuf vs. `senè` = bœuf castré ; `fare` = âne vs. sang).
3. **Recherche ciblée** des formes manquantes dans les sources autorisées (glossaire Soninkara/Hadiya Wagué ;
   publication scientifique Halaoui 2002). Aucune recherche répétée inutile.
4. **Attribution d'un statut** parmi les six valeurs autorisées, en distinguant attestation documentaire,
   candidat à vérifier, variété régionale, à confirmer au Gajaaga, non résolu, déjà présent dans le corpus.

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
| Correspondances existantes (DÉJÀ PRÉSENT DANS LE CORPUS) | **19** |
| Formes documentées (ATTESTÉ DOCUMENTAIREMENT) | **0** |
| Nouveaux candidats (CANDIDAT À VÉRIFIER) | **30** |
| Formes à confirmer au Gajaaga (À CONFIRMER AU GAJAAGA) | **3** |
| Variantes régionales (VARIANTE RÉGIONALE) | **1** |
| Formes attestées documentairement (ATTESTÉ DOCUMENTAIREMENT) | **0** |
| Formes documentées au total (ATTESTÉ + DÉJÀ PRÉSENT) | **19** |
| Notions non résolues (NON RÉSOLU) | **47** |

Les 100 notions sont continues (1→100), sans doublon artificiel. Les quatre fichiers sont mutuellement cohérents.
**Les comptes ci-dessus correspond exactement aux CSV `lot0X_*_100.csv` générés au commit audit 6 (b083227+).**

## 5. Distribution par bloc de notions

- **Bovins (1–10):** `sene` (Bœuf, corpus); `na-yaxare` (Vache, corpus); `gunbo` (Taureau, candidat); `nallenme` (Veau, corpus); `yeere` (Génisse, corpus); `sanburi` (Zébu, candidat); `senè / sene` (Bœuf castré, variété régionale); `benne` (Cornes, corpus)
- **Ovins (11–20):** `jaaxe` (Mouton, corpus); `jaxa-yaxare` (Brebis, corpus); `jaaxandige` (Bélier, corpus); `jaxallenme` (Agneau, corpus)
- **Caprins (21–30):** `sugo` (Chèvre, corpus); `sugundige` (Bouc, corpus); `sugullenme` (Chevreau, corpus)
- **Équidés (31–40):** `si` (Cheval, corpus); `si-yaxare` (Jument, corpus); `si-yugo` (Étalon, corpus); `sillenme` (Poulain, corpus); `fare` (Âne, corpus); `sinfare` (Mulet, candidat); `fari xoore` (Mule, candidat)
- **Petits animaux (41–50):** `wulle` (Chien, candidat); `muusine` (Chat, candidat); `boore` (Pigeon domestique, candidat); `jaajinboore` (Tourterelle domestique, candidat)
- **Volailles (51–60):** `ganma` (Coq, candidat); `selinŋe` (Poule, candidat); `wandalle` (Canard, candidat); `xaxara` (Cane, candidat)
- **Reproduction/morphologie (61–70):** `bangaye` (Naissance animale, candidat); `saare` (Mise bas, à confirmer); `kati` (Gestation, candidat); `kawandi` (Accouplement, candidat); `sugu` (Allaitement, à confirmer); `faatiye` (Mort d'un animal, candidat)
- **Alimentation/abris (71–82):** `burutolle` (Pâturage, candidat); `fuura` (Mangeoire, candidat); `dukku` (Poulailler, candidat); `galle` (Enclos, candidat)
- **Pratiques d'élevage (83–90):** `nagaana` (Berger, candidat); `xamu` (Traire, candidat); `nagaani` (Faire paître, candidat); `minindi` (Abreuver, candidat); `bori` (Attacher un animal, à confirmer); `nagaani` (Garder un troupeau, candidat)
- **Parties/pathologies (91–100):** `ta` (Patte, corpus); `kopobe` (Sabot, candidat); `ñuuñu` (Museau, candidat); `qoqqe` (Queue, candidat); `jigijikke` (Crinière, candidat); `benne` (Corne, corpus); `konbe` (Mamelle, candidat)

*Les statuts indiqués entre parenthèses sont ceux des CSV `lot0X_*_100.csv` courants (audit 6).*

## 6. Sources utilisées

1. **Lexique de base** — `data/source/lexique-soninke-fr-base.csv` (Girier — lexique, RES-0158…0247 ; Dictionnaire soninké SIL/IPS ; Dictionnaire soninké.docx / Google Doc ; CNRS transcription tonale ; validations de référents).
2. **Registre faune candidats** — `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv`.
3. **Registre d'attestations de référents** — `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv` (0 hit utile supplémentaire).
4. **Glossaire Soninkara / Hadiya Wagué** — `goumbou.free.fr/documents/glossaire-soninke-fran-ais.pdf`.
   Niveau de fiabilité : **glossaire communautaire** — formes à confirmer, jamais une attestation locale Gajaaga.
5. **Halaoui (2002)** — *Singulier et pluriel dans le nom en soninke*, Journal of West African Languages, vol. 33.
   Attestation scientifique de `senè / sene` = bœuf castré (parlers de Mauritanie). Source académique, domaine vérifiable.
6. **Faidherbe (1887)** — *Langues sénégalaises* (archive.org, domaine public). Attestations historiques : `Broké` (génisse), `Diakhallémé` (agneau). Confidence **basse**, OCR à vérifier.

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
- Sites de dictionnaires génériques sans provenance vérifiable pour la forme soninké (Wikipedia, Wiktionnaire, etc.) — non retenus comme attestations.
- Toutes les sources dont la provenance géographique/parler ne pouvait être identifiée ont été exclues ou marquées `non précisé` sans être présentées comme Gajaaga.

## 8. Fiches de variantes et non résolus

- **`lot01_animaux_elevage_variantes.csv`** — 35 lignes : pour chaque notion avec formes alternatives,
  les variantes/orthographes alternatives (ex. `jaxe` pour `jaaxe` ; `baxalle` pour `sinfare` ; `saafo` pour `jigijikke`).
  Les variantes **n'ont pas été fusionnées** dans les formes principales : à valider séparément.
- **`lot01_animaux_elevage_non_resolus.csv`** — 47 lignes : notions sans forme trouvée, avec piste d'élicitation
  (quelles formes semblent exister dans des registres voisins sans être confirmées).

## 9. Problématiques et recommandations pour l'audit

1. **Formes régionales vs. Gajaaga/Bakel :** `senè/sene` (bœuf castré, Mauritanie) reste **séparée** de `sene`
   (bœuf, Girier). Ne pas auto-réintégrer ni présenter comme Gajaaga sans attestation locale.
2. **Homonymies à ne pas fondre :** `sene` (bœuf) vs. `senè` (bœuf castré) ; `fare` (âne) vs. `fare` (sang) ;
   `sugo/sugu` (chèvre / téter) ; `nagaana` (berger) vs. `nagaani` (paître/garder).
3. **Glossaire ≠ attestation :** `saare`, `sugu` (allaitement), `bori` (attacher), `setu` (cheval) sont des
   traductions de glossaire — statut `À CONFIRMER AU GAJAAGA`, jamais `ATTESTÉ`.
4. **Vacants critiques pour l'élevage :** troupeau (collectif), castration, étable/bergerie, fourrage/foin,
   reproduciture fine (accouplement, fécondation, sevrage), pathologies (maladie, parasite). Ces notions
   demanderont une élicitation directe sur le terrain Gajaaga/Bakel.
5. **Ce document n'est pas prêt pour la production.** Toute intégration dans le lexique officiel doit passer
   par un contrôle linguistique humain (sens exact, catégorie grammaticale, homonymes, variants orthographiques,
   distinction sexe/âge/espèce) avant toute fusion.

## 10. Fichiers créés (tous dans `research/lexicon/fauna/`)

| Fichier | Contenu |
|---|---|
| `lot01_animaux_elevage_100.csv` | Tableau principal : 100 notions, colonnes N°/Français/Soninke/Région/Définition/Source/Statut |
| `lot01_animaux_elevage_rapport.md` | Ce rapport d'audit |
| `lot01_animaux_elevage_variantes.csv` | Variantes/formes alternatives (35 lignes) |
| `lot01_animaux_elevage_non_resolus.csv` | Notions non résolues + pistes d'élicitation (47 lignes) |
| `research/lexicon/fauna/lot01_extract.py` | Script d'extraction (lecture seule, réutilisable) |
| `research/lexicon/fauna/lot01_build.py` | Script de génération des CSV (lecture seule, réutilisable) |

**Aucun fichier de corpus officiel (`data/`) n'a été modifié, fusionné ou supprimé.**
