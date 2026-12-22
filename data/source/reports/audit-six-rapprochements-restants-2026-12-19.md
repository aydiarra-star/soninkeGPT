# Audit ciblé des six rapprochements encore à vérifier

Date : 19 décembre 2026  
Branche : `chore/tri-lot-lexical-2026-12-18`  
Périmètre : six formes du registre L57-L70 comparées aux fiches du lexique actif.

## Résultat

Cet audit vérifie les entrées réellement présentes dans `data/source/lexique-soninke-fr-base.csv`. Il documente les rapprochements, mais ne transforme aucune hypothèse en variante confirmée. Les statuts restent inchangés tant que le référent n'a pas confirmé les relations.

| Candidate | Fiche(s) active(s) | Constat | Décision conservatoire |
|---|---|---|---|
| `joppa` — « commencer quelque chose » | `SNK-LEX-2873 jopa` — « commencer » | Le sens est proche. Le référent a déjà confirmé `joppa` et `joppe` comme deux formes distinctes, mais n'a pas confirmé `joppa = jopa`. | Garder `joppa`, `joppe` et `jopa` séparés jusqu'à arbitrage. |
| `bane` — « chez » | `SNK-LEX-0211 banŋe` — « chez, vers ; côté, parti » | La glose correspond, mais la différence graphique `n/ŋ` reste à valider. La fiche active classe la forme comme nom avec emploi postpositionnel. | Ne pas normaliser `bane` en `banŋe`. |
| `bucce` — « jeune » | `SNK-LEX-0264 bucine` — « petit, peu ; jeune » | Le sens « jeune » est commun. Le référent a explicitement distingué `bucce` (« jeune ») de `buccene` (« les plus jeunes »). | Conserver les trois graphies ; le lien avec `bucine` reste à confirmer. |
| `baraaje` — « grâce divine » | `SNK-LEX-0213 baraji` et `SNK-LEX-0214 barake` | Les fiches actives contiennent des sens proches : grâce divine/bénédiction pour `baraji`, bénédiction/prospérité/protection pour `barake`. Cela ne prouve pas que `baraaje` soit une variante de l'une ou l'autre. | Maintenir `baraaje` comme candidate distincte. |
| `xarawunde` — « enseignant » | `SNK-LEX-5145 xaranŋunde` — « enseignement » | Les notions sont liées, mais « enseignant » désigne une personne et « enseignement » une activité/un contenu. Les catégories grammaticales et les sens ne sont pas interchangeables. | Ne pas fusionner ni déclarer une variante sur la seule proximité. |
| `buccene` — « les plus jeunes » | `SNK-LEX-0264 bucine` — « petit, peu ; jeune » | La proximité de sens est réelle, mais la distinction référentielle `bucce` / `buccene` est explicite. | Préserver `bucce` et `buccene` ; demander confirmation avant tout lien avec `bucine`. |

## Cas séparé : `jonu` et `joŋu`

La candidate `jonu` (« la première culture ») ne doit pas être rapprochée automatiquement de `SNK-LEX-2885 joŋu`, dont les sens actifs sont « alliance / relation spéciale historique » et « labour ». La proximité graphique n'établit pas l'identité lexicale ; les sens fournis restent distincts et le contexte exact de « première culture » devra être documenté.

## Conclusion

- Les six statuts de tri restent inchangés : aucun nouveau rapprochement n'est déclaré confirmé.
- `jonu/joŋu` reste classé `sens_a_documenter`.
- Aucune ligne du lexique actif, du fichier grammatical ou des fichiers audio validés n'a été modifiée.
- Les validations du référent sont préservées ; aucune graphie comportant `ŋ`, `ñ` ou une géminée n'est normalisée.
