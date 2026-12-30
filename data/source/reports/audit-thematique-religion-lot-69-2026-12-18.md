# Audit thématique — candidats religieux du lot de 69 (18 décembre 2026)

## Périmètre et méthode

Audit des 11 fiches du registre `data/candidates/lot-referent-2026-12-18.csv` classées provisoirement `religion`, par comparaison avec les 5 570 lignes de `data/source/lexique-soninke-fr-base.csv` sur la branche de cette PR.

Contrôles effectués : graphies principales, champs de variantes, gloses françaises et définitions. Les statuts et provenances des entrées rapprochées ont été conservés dans l'analyse. Une proximité graphique ou sémantique n'est pas une preuve d'identité lexicale. Les statuts du registre candidat restent inchangés : `a_verifier`.

## Résultats par candidat

| Candidat | Glose transmise | Rapprochement observé dans le lexique | Conclusion prudente |
|---|---|---|---|
| `sallifana` | prière de midi | `salle` (SNK-LEX-4243, « prière / fête, cérémonie », `source_externe_a_verifier`), `laxasara` (SNK-LEX-3401, prière de seize heures, `source_externe_a_verifier`), `ɲaagaye` (SNK-LEX-3936, « prière », `source_externe_a_verifier`) | Aucun équivalent exact établi pour « prière de midi ». Les entrées citées documentent le champ religieux mais ne valident pas la forme ni l'horaire précis. |
| `saxufo` | prière de nuit | `soxufo` (SNK-LEX-4517, « couchette, lit / prière faite avant de se coucher la nuit », `source_externe_a_verifier`) | Rapprochement phonétique et sémantique à examiner. La forme candidate ne doit pas être ajoutée comme variante sans validation orale/dialectale. |
| `suxufo` | prière de nuit | Même entrée `soxufo` (SNK-LEX-4517, statut `source_externe_a_verifier`) | Même réserve. Garder `saxufo` et `suxufo` distincts ; ne pas choisir arbitrairement l'une des deux formes. |
| `faajiri` | prière de l’aube ; aube | `fajiri` (SNK-LEX-1910, « aube », `candidat_dictionnaire_a_verifier`) ; `lafajiri` (SNK-LEX-3349, « aube, aurore / prière du matin », `source_externe_a_verifier`) | Le sens est cohérent avec le champ de l'aube, mais les deux rapprochements ne sont pas des validations. La forme `fajiri` est elle-même candidate non validée. |
| `sun-xaso` | Ramadan | `sunxaso` (SNK-LEX-4560, « mois de Ramadan… », `source_externe_a_verifier`) | Écart limité au trait d'union. C'est un candidat de normalisation orthographique, pas une variante validée ; vérifier la convention de segmentation. |
| `annabi` | prophète Mahomet | `annabinyinme` (SNK-LEX-5512, « prophète », `source_externe_a_verifier`), `faare` (SNK-LEX-1884, « messager, envoyé, prophète / message », `candidat_dictionnaire_a_verifier`) | Proximité de domaine uniquement. La segmentation de `annabinyinme` et l'autonomie de `annabi` ne sont pas démontrées. |
| `aljanna` | paradis | Aucun équivalent direct de glose exploitable identifié dans les entrées comparées. | Conserver comme candidat isolé ; demander une phrase d'exemple et une confirmation de prononciation. |
| `almaami` | imam | Aucun équivalent direct de glose exploitable identifié dans les entrées comparées. | Conserver comme candidat isolé ; comparer à `alimaami` fourni séparément dans le lot, sans fusion automatique. |
| `amiina` | amen | Aucun équivalent direct fiable identifié. | Ne pas confondre avec `Anmiina` sans confirmation de la voyelle initiale, de la nasalité et de la prononciation. |
| `junuubu` | péché | `junubu` (SNK-LEX-2905, « punition pour les péchés… / péché », `valide_par_referent_linguistique`) ; `junubungolle` (SNK-LEX-2906, « péché », même statut) | Correspondance sémantique nette, mais la gémination/voyelle longue de `junuubu` n'est pas documentée comme variante. Ne pas modifier l'entrée validée ; soumettre la différence au référent. |
| `halaki` | détruire par intervention divine | Aucun équivalent direct fiable identifié dans le contrôle des gloses et définitions. | Le sens est fortement contextualisé. Exiger une phrase complète et le contexte d'emploi avant d'en faire une entrée verbale autonome. |
| `debere` | fétiche ; idole | `booli` (SNK-LEX-0558, « idole », `candidat_dictionnaire_a_verifier`), `boori` (SNK-LEX-0561, « fétiche », `candidat_dictionnaire_a_verifier`), `korote` (SNK-LEX-3232, « fétiche, sortilège, mauvais sort », `valide_par_referent_linguistique`) | Recouvrement sémantique seulement. Aucune proximité formelle suffisante n'établit une équivalence avec `debere`. Préserver la distinction entre les lexèmes. |

## Observations transversales

1. **Les entrées religieuses rapprochées n'ont pas toutes le même niveau de validation.** `junubu` est validé par le référent linguistique ; `soxufo`, `sunxaso`, `salle`, `laxasara`, `lafajiri` et `annabinyinme` sont des sources externes à vérifier ; `fajiri`, `booli` et `boori` sont des candidats dictionnaire à vérifier. Ces statuts ne sont pas interchangeables.
2. **Le lot ne fournit pas de preuves suffisantes pour fusionner des formes.** En particulier : `saxufo` / `suxufo` / `soxufo`, `faajiri` / `fajiri` / `lafajiri`, `sun-xaso` / `sunxaso`, `annabi` / `annabinyinme`, `junuubu` / `junubu`.
3. **Les catégories sont des étiquettes de classement proposées.** La catégorie `religion` ne valide ni la glose, ni la forme, ni le statut d'attestation.
4. **Aucune modification du lexique actif, des variantes, des exemples, des définitions ou des audios n'est effectuée par cet audit.** Les 11 candidats restent `a_verifier`.

## Éléments à demander au référent

- Pour `sallifana`, `saxufo`, `suxufo`, `faajiri` : une phrase naturelle pour chaque forme, et si possible une prononciation enregistrée, en précisant la variété.
- Pour `sun-xaso`, `annabi`, `aljanna`, `almaami`, `amiina` : confirmer la segmentation et la prononciation exactes ; préciser si les formes sont autonomes ou seulement présentes dans des composés.
- Pour `halaki` : fournir un exemple en contexte qui établit la valence et le sens de « détruire par intervention divine ».
- Pour `junuubu` : arbitrer la différence phonologique avec `junubu` sans toucher à l'entrée déjà validée.
- Pour `debere` : fournir un contexte culturel précis permettant de distinguer le sens de ceux de `booli`, `boori` et `korote`.

**Décision de l'audit :** aucune promotion automatique. Les 11 lignes restent candidates non validées et le lexique de production reste inchangé.
