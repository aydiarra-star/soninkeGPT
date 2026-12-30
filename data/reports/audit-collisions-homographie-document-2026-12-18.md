# Audit ciblé — collisions de forme et risques de faux rapprochement

Date : 2026-12-18  
Source primaire comparée : « Mots soninké.docx », sections « Famille, société et personnes », « Lieux et temps », « Couleurs, animaux, nature et météo » et « Particules grammaticales ».  
Périmètre : contrôler si une correspondance calculée sur la seule forme écrite désigne réellement le même lexème. Cet audit ne valide aucune nouvelle traduction.

## Cas vérifiés dans le document

| Forme | Occurrence dans le document | Entrée actuellement rapprochée | Risque / décision |
|---|---|---|---|
| `na` | « Vache, bœuf » dans la section Animaux ; « Marqueur du subjonctif / infinitif transitif » dans la section Particules et marqueurs grammaticaux | SNK-GRM-0017 `na` : marqueur grammatical (« que, pour que ») | Homographie possible entre nom animal et marqueur grammatical. La ligne de collision animale ne doit pas être interprétée comme une équivalence avec la glose grammaticale. Conserver les deux occurrences documentaires séparées et demander une attestation/exemple pour le nom animal. |
| `xaabila` | « Quartier » dans Famille, société et personnes | SNK-LEX-5066 `Xaabila` : nom propre « Caïn » | La casse normalisée rapproche deux gloses sans preuve d'identité. Ne pas remplacer le nom propre ni fusionner le sens « quartier ». Vérifier tons, prononciation et exemples. |
| `kanda` | « Aéroport » dans Lieux et temps | SNK-LEX-3008 `kanda` : verbe/nom autour de diriger, autorité, direction, pouvoir | La forme identique ne suffit pas à établir un lien sémantique. Maintenir le sens du document comme candidat distinct à arbitrer ; ne pas modifier l'entrée existante. |
| `daara` | « École coranique » dans Famille, société et personnes | SNK-LEX-1500 : « endommager, faire du mal à » | Risque élevé de rapprochement lexical erroné ou d'homonymie. Le sens institutionnel doit rester une occurrence candidate indépendante tant qu'une preuve ne relie pas les deux. |
| `kere` | « Craie » dans Objets, maison, nourriture et boissons | SNK-LEX-0844 : « ici » | Les gloses sont distinctes ; ne pas présenter la collision comme une traduction confirmée. Vérifier la forme et le contexte d'usage. |
| `sellaade` | « Balai » dans Objets, maison, nourriture et boissons | SNK-LEX-4355 : « variété d'arbre » | Une relation matière/objet est possible mais non démontrée. Ne pas fusionner sans exemple ni source indépendante. |
| `faara` | « Jardin » dans Lieux et temps | SNK-LEX-1882 : « membrane, diaphragme » | Divergence sémantique importante ; conserver séparément et demander une attestation. |

## Consignes de traitement

1. Une clé de rapprochement fondée sur la graphie normalisée sert à détecter une collision, pas à déclarer une synonymie.
2. Les entrées documentaires gardent leur provenance et leur statut `candidat_document_a_verifier`.
3. Les entrées déjà validées ou fournies par référent ne sont ni remplacées ni rétrogradées par cet audit.
4. Les cas de `na` doivent être distingués par section/contexte : l'occurrence animale et l'occurrence grammaticale ne sont pas interchangeables.
5. Aucune fusion automatique, aucune nouvelle glose et aucune validation linguistique ne sont autorisées sur la base de cette seule comparaison.

## Conclusion

Sept cas concrets montrent pourquoi les 293 collisions doivent rester des alertes de rapprochement et non des corrections automatiques. Cet audit apporte une priorité de revue sémantique et de désambiguïsation ; il ne tranche pas les homonymies.
