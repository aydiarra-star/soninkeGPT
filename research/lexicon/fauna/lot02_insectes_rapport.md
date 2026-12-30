# LOT 2 — Insectes, arachnides et autres petites créatures — 100 notions
## Rapport d'extraction, de recherche et d'audit (document de travail)

**Date :** 2026-12-29
**Branche :** `research/fauna-lots-01-02-03` (depuis `main` `1bbcfbf`)
**Statut :** document de base pour audit linguistique humain — **non prêt pour intégration** dans SoninkeGPT

---

## 1. Objectif

Produire un inventaire lexical de 100 notions françaises relatives aux insectes, arachnides, myriapodes,
mollusques et autres petites créatures, avec pour chaque notion une forme soninké (ou l'absence de forme),
une région, une définition, une source et un statut de fiabilité. **Aucun fichier de corpus officiel n'a été modifié.**

## 2. Méthodologie

1. **Extraction automatique** via `research/lexicon/fauna/lot02_extract.py` (lecture seule, 0 modification de corpus) :
   - lexique de base `data/source/lexique-soninke-fr-base.csv` ;
   - registre faune candidats `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv` ;
   - registre d'attestations de référents `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv`.
   - Match par mots entiers (`word_boundary_match`) pour les mots courts, sous-chaine pour les locutions.
   - Résultat de l'extraction : **129 hits dans le lexique de base, 36 dans le registre faune, 0 dans le registre d'attestations**.
2. **Revue manuelle** de chaque notion : filtrage des faux positifs (notamment les termes de culture, de vêtements,
   de bois, d'être humain qui apparaissent par mot-clé mais ne désignent pas un insecte) ; distinction des sens ;
   repérage des homonymes (ex. `xuude` = ver/chenille vs. `dugunoxo` = ver de terre ; `bosi/sugi` = sucer vs. insecte suceur).
3. **Attribution d'un statut** parmi les six valeurs autorisées, en distinguant attestation documentaire,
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
| Correspondances existantes (DÉJÀ PRÉSENT DANS LE CORPUS) | **5** |
| Formes documentées (ATTESTÉ DOCUMENTAIREMENT) | **0** |
| Nouveaux candidats (CANDIDAT À VÉRIFIER) | **35** |
| Formes à confirmer au Gajaaga (À CONFIRMER AU GAJAAGA) | **3** |
| Variantes régionales (VARIANTE RÉGIONALE) | **0** |
| Formes attestées documentairement (ATTESTÉ DOCUMENTAIREMENT) | **0** |
| Formes documentées au total (ATTESTÉ + DÉJÀ PRÉSENT) | **5** |
| Notions non résolues (NON RÉSOLU) | **57** |

Les 100 notions sont continues (1→100), sans doublon artificiel. Les quatre fichiers sont mutuellement cohérents.
**Les comptes ci-dessus correspond exactement aux CSV `lot0X_*_100.csv` générés au commit audit 6 (b083227+).**

## 5. Distribution par bloc de notions

- **Insectes volants (1–20):** `moxaane` (Moustique, candidat); `siyanŋe` (Mouche, candidat); `tulle` (Abeille, candidat); `jaame` (Guêpe, candidat); `jaame` (Frelon, candidat); `Moodillenme` (Papillon, candidat); `xuude` (Chenille, candidat); `buure` (Criquet, candidat); `buure` (Sauterelle, candidat); `deebune` (Fourmi volante, candidat)
- **Insectes rampants (21–40):** `Boroxonille` (Fourmi, corpus); `boroxonjile` (Fourmi noire, candidat); `denŋeñe` (Fourmi rouge, candidat); `xingiñe` (Fourmi magnan, candidat); `xaase` (Termite, candidat); `Suturan-fuune` (Cafard, corpus); `Xiñinxiña` (Punaise, candidat); `Xiñinxiña` (Punaise de lit, corpus); `danme` (Puce, candidat); `duune` (Pou, candidat); `fette` (Morpion, candidat); `kanmenlenme` (Scarabée, candidat)
- **Arachnides (41–50):** `Sanbamiraana` (Araignée, corpus); `Sanbamiraana` (Grande araignée, à confirmer); `Sanbamiraana` (Araignée sauteuse, à confirmer); `Sanbamiraana` (Araignée venimeuse, à confirmer); `sanbameranjala` (Toile d'araignée, candidat); `ñanto` (Scorpion, candidat)
- **Vers et myriapodes (51–60):** `dugunoxo` (Ver de terre, candidat); `ñece` (Sangsue, candidat); `ñantonsi` (Mille-pattes, candidat); `tuŋuñiñe` (Iule, candidat); `quudo` (Larve d'insecte, candidat)
- **Mollusques et aquatiques (61–70):** `Tanbaxodoone` (Escargot, candidat); `xaafura` (Moule d'eau douce, candidat)
- **Insectes nuisibles (71–80):** **tous NON RÉSOLU**
- **Morphologie (81–90):** `kanpe` (Aile d'insecte, candidat); `ta` (Patte d'insecte, corpus); `yelle` (Œuf d'insecte, candidat)
- **Comportements (91–100):** `bunu` (Piquer, candidat); `xiñi` (Mordre, candidat); `neenu` (Ramper, candidat); `kanpindi` (Voler (pour un insecte), candidat); `sonundi` (Tisser une toile, candidat)

*Les statuts indiqués entre parenthèses sont ceux des CSV `lot0X_*_100.csv` courants (audit 6).*

## 6. Sources utilisées

1. **Lexique de base** — `data/source/lexique-soninke-fr-base.csv` (Girier — lexique, RES-0278…0302 ; Dictionnaire soninké SIL/IPS ;
   Dictionnaire soninké.docx / Google Doc ; CNRS transcription tonale ; validations de référents — lot 27 ; Faidherbe 1887).
2. **Registre faune candidats** — `data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv`.
3. **Registre d'attestations de référents** — `data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv` (0 hit utile).
4. **Faidherbe (1887)** — *Langues sénégalaises* (archive.org, domaine public). Attestation historique : `Sambamirané` = araignée (p. 79).
   Confidence élevée, OCR à vérifier.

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
- Dictionnaires génériques web sans provenance vérifiable pour la forme soninké — non retenus comme attestations.
- Toutes les sources dont la provenance/parler ne pouvait être identifié ont été exclues ou marquées `non précisé`
  sans être présentées comme Gajaaga.

## 8. Fiches de variantes et non résolus

- **`lot02_insectes_variantes.csv`** — 22 lignes : formes alternatives/orthographiques (ex. `Suwaane/Siyane/siyánŋè` pour mouche ;
  `bununbuna/bunanbuna` pour guêpe ; `tuŋuñiñe/Tugunuuñe` pour mille-pattes). **Non fusionnées** — à valider séparément.
- **`lot02_insectes_non_resolus.csv`** — 57 lignes : notions sans forme, avec piste d'élicitation et, le cas échéant,
  mention des faux positifs écartés.

## 9. Recommandations pour l'audit

1. **Faux positifs documentés** : plusieurs notions (insecte du mil, insecte des vêtements, insecte du bois,
   insecte parasite de l'être humain) n'ont retourné que des termes hors-sens. Ils sont marqués NON RÉSOLU avec
   la raison explicite — ne pas les résoudre par déduction.
2. **Formes génériques vs. notions spécifiques :** `siyanŋe` = mouche (non « domestique »/« bleue ») ; `jaame` = guêpe/frelon ;
   `buure` = criquet/sauterelle (non « terrestre » ni « locuste »). Les distinctions spécifiques restent à éliciter.
3. **Glosses zoologiques à étendre :** `kanpe` (aile), `kanpindi` (voler) sont **formées candidates** (CANDIDAT À VÉRIFIER) mais leur glosse mentionne l'oiseau ;
   usage insecte à confirmer → CANDIDAT À VÉRIFIER.
4. **Homonymies préservées :** `xuude` (ver/chenille) vs. `dugunoxo` (ver de terre) ; `bosi/sugi` (sucer, verbe) vs.
   « insecte suceur de sang » (pas de nom) ; `sufa` (piquer scorpion) vs. `bunu` (piquer insecte/épine).
5. **Ce document n'est pas prêt pour la production.** Toute intégration doit passer par un contrôle linguistique humain
   (sens exact, catégorie grammaticale, homonymes, variants orthographiques, distinction espèce/stade) avant toute fusion.

## 10. Fichiers créés (tous dans `research/lexicon/fauna/`)

| Fichier | Contenu |
|---|---|
| `lot02_insectes_100.csv` | Tableau principal : 100 notions, colonnes N°/Français/Soninke/Région/Définition/Source/Statut |
| `lot02_insectes_rapport.md` | Ce rapport d'audit |
| `lot02_insectes_variantes.csv` | Variantes/formes alternatives (22 lignes) |
| `lot02_insectes_non_resolus.csv` | Notions non résolues + pistes d'élicitation (57 lignes) |
| `research/lexicon/fauna/lot02_extract.py` | Script d'extraction (lecture seule, réutilisable) |
| `research/lexicon/fauna/lot02_build.py` | Script de génération des CSV (lecture seule, réutilisable) |

**Aucun fichier de corpus officiel (`data/`) n'a été modifié, fusionné ou supprimé.**
