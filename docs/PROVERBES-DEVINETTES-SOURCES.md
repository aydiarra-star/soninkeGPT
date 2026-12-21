# Proverbes (taali) et devinettes (gunanŋe) sourcés

Date : 21 décembre 2026. Ce module ajoute à SoninkeGPT un entraînement à la mémoire du lexique adossé à des énoncés de la tradition orale soninké : proverbes (`taali`, plur. `taalinu`) et devinettes (`gunanŋe`). Aucun énoncé n'est inventé, recomposé ni complété.

## Fichiers

| Fichier | Rôle |
|---|---|
| `data/candidates/proverbes-devinettes-2026-12-21.csv` | Relevé candidat, séparateur `;`, une ligne par énoncé avec sa source, son statut de droits et son statut de validation. |
| `data/validation/proverbes-devinettes.json` | Référentiel chargé par l'application (`state.proverbs`) : énoncés, gloses de la source, attribution, URL, statut des droits, mots-clés rattachés au lexique validé. |
| `data/source/registre-provenance-licences.csv` | Lignes de droits ajoutées pour chaque source. |
| `proverbs.js` | Noyau de mémorisation (remise en ordre, mot manquant, progression espacée) et interface du panneau « Proverbes & devinettes ». |
| `app.js` | Réponse « Donne-moi un proverbe / une devinette », bloc bilingue `{{pair:…|proverbe|devinette}}`, rappel dans le contexte envoyé au modèle, favoris. |
| `academy.js` | Injection des énoncés dans le parcours (niveau `maitrise`) avec une attestation propre « énoncé sourcé ». |

## Sources et statut des droits

| Source | Contenu repris | Statut des droits |
|---|---|---|
| Portail Soninkara — article 213 (Wagalémé, 2011) | 13 proverbes bilingues | `A_CLARIFIER` — citation courte avec attribution |
| Portail Soninkara — article 1752 (Demba Soumaré, 2011) | 18 proverbes bilingues | `A_CLARIFIER` — citation courte avec attribution |
| Portail Soninkara — météorologie (Chastanet, 2013) | 2 proverbes bilingues | `A_CLARIFIER` — citation courte avec attribution |
| Portail Soninkara — article 4805 (Madibiramu Kante, 2014) | 1 énoncé court ; le récit long n'est pas repris | `A_CLARIFIER` — citation courte avec attribution |
| Wikipédia (en) — *Oral traditions of the Soninke people* | 3 devinettes bilingues avec leur réponse | `PARTIELLE` — CC BY-SA 4.0, attribution requise |
| SIL — *Taalin kitaabe* (1999) et *Gunnandeppu* (2016) | Contrôle interne uniquement | `NON_AUTORISE_POUR_PUBLICATION` — non publiés |

Les recueils SIL ne sont pas publiés : aucune forme de ces PDF n'entre dans `proverbes-devinettes.json`. La licence incertaine des articles Soninkara n'empêche pas la démonstration (citation courte attribuée) mais reste tracée `A_CLARIFIER` dans le registre.

## Statut de validation des énoncés

- `validation_status` : `enonce_source_a_valider_par_referent` — distinct du lexique (`valide_par_referent_linguistique`, `source_externe_a_verifier`…).
- `glose_status` : `glose_source_non_revalidee` — la glose française est celle de la source et est affichée comme « à vérifier ».
- Les énoncés ne sont **jamais** injectés dans `state.entries` (le lexique partagé avec le moteur de conversation). L'Académie les ajoute à sa propre copie du parcours avec une attestation « énoncé sourcé ».
- Les `mots_cles` d'un énoncé ne sont retenus que s'ils correspondent à une **entrée unique** du lexique validé (comparaison stricte `normalizeLexicalKey`, tons conservés : `ken` n'hérite pas de `kên`). La glose lexicale est celle du lexique, jamais une déduction du proverbe.

## Entraînement à la mémoire

Deux exercices par énoncé, construits **uniquement** avec les mots déjà présents dans l'énoncé source (`proverbs.js`) :

1. **Remise en ordre** : mêmes mots, ordre aléatoire déterministe, réponse comparée à l'énoncé source.
2. **Mot manquant** : le mot retiré provient de l'énoncé, de préférence un mot-clé rattaché au lexique validé.

La progression est stockée sur l'appareil (`soninkegpt.proverbs.memory.v1`) avec des intervalles de révision croissants (0, 1, 3, 7, 21, 45 jours) ; une erreur ramène la carte en première boîte. Les énoncés jamais vus sont proposés en premier.

## Validation par le référent

Toute correction d'un énoncé ou de sa glose doit être consignée avant de modifier le `validation_status` ou le `glose_status` correspondant dans `data/validation/proverbes-devinettes.json` et dans le CSV candidat.
