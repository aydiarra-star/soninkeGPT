# Triage des 50 formes sans correspondance exacte

Date : 19 décembre 2026  
Branche : `chore/tri-lot-lexical-2026-12-18`

## Périmètre et méthode

Les 50 formes ci-dessous sont celles du registre L57-L70 qui n'ont pas de correspondance exacte dans la colonne `soninke` du lexique actif, après normalisation Unicode NFC et casse. Cette absence n'est pas une preuve d'absence lexicale.

Les champs de variantes actifs ont aussi été examinés. Les rapprochements orthographiques de distance faible ont été filtrés par sens et présentés uniquement comme pistes. La distance de caractères ne suffit jamais à établir une variante soninké.

## Résultat du tri

| Statut de tri | Nombre | Sens |
|---|---:|---|
| `nouvelle_entree_candidate` | 21 | Aucun rapprochement assez étayé ; candidate distincte, non encore promue. |
| `graphie_a_verifier` | 18 | Rapprochement de forme ou de sens à vérifier avec le référent. |
| `variante_deja_declaree` | 7 | Variante déjà mentionnée dans le lexique actif ; pas de doublon à créer. |
| `homonyme_a_preserver` | 3 | Plusieurs sens validés doivent rester distincts. |
| `sens_a_documenter` | 1 | Proximité formelle mais sens différent ; documentation nécessaire. |

## Détail par forme

| ID candidat | Forme | Glose validée | Statut | Cible(s) active(s) | Note |
|---|---|---|---|---|---|
| L57L70-SNK-005 | `befe` | Couloir-antichambre des maisons de village | `nouvelle_entree_candidate` | — | Aucun rapprochement pertinent identifié dans le contrôle de forme ; conserver comme candidate. |
| L57L70-SNK-007 | `buki` | Livre, bouquin | `nouvelle_entree_candidate` | — | Aucun rapprochement pertinent identifié ; conserver comme candidate. |
| L57L70-SNK-008 | `bundanne` | Arc | `graphie_a_verifier` | — | SNK-LEX-0605 bundanŋe = arc ; glose identique, graphies distinctes. Vérifier la distinction n/ŋ. |
| L57L70-SNK-014 | `jonge` | Toit | `variante_deja_declaree` | SNK-LEX-2850:jonga | SNK-LEX-2850 jonga déclare déjà jonge comme variante ; pas de doublon à créer. |
| L57L70-SNK-016 | `texe` | Natte (≠ texe « fermer ») | `homonyme_a_preserver` | — | Deux sens validés dans le lot (natte / fermer) ; vérifier les deux usages et conserver les catégories distinctes. |
| L57L70-SNK-017 | `xarallenme` | Apprenti, élève | `graphie_a_verifier` | — | SNK-LEX-5139 xarallenma = étudiant, disciple ; la glose apprenti/élève est proche mais non identique. |
| L57L70-SNK-021 | `tawo` | Avoir chaud, être chaud (emploi rapproché : échauffer) | `variante_deja_declaree` | SNK-LEX-4740:tewo | SNK-LEX-4740 tewo déclare tawo comme variante ; même emploi confirmé par le référent. |
| L57L70-SNK-024 | `texe` | Fermer (≠ texe « natte ») | `homonyme_a_preserver` | — | Deux sens validés dans le lot (natte / fermer) ; vérifier les deux usages et conserver les catégories distinctes. |
| L57L70-SNK-028 | `timi` | Jouer d'un instrument de musique (≠ timi « sentir ») | `homonyme_a_preserver` | — | Le référent distingue jouer d'un instrument de sentir ; préserver les deux sens. |
| L57L70-SNK-031 | `toori` | Introniser | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé par la forme seule. |
| L57L70-SNK-035 | `xamu` | Traire | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé par la forme seule. |
| L57L70-SNK-038 | `xaña` | Chasser (du gibier) | `graphie_a_verifier` | — | SNK-LEX-5129 xaɲa = chasser ; graphie très proche mais ñ/ɲ doit être vérifié, ne pas normaliser. |
| L57L70-SNK-040 | `xayi` | Envoyer | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé par la forme seule. |
| L57L70-SNK-048 | `bori` | Attacher un chameau | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé par la forme seule. |
| L57L70-SNK-053 | `burunjaaji` | Mal attacher | `nouvelle_entree_candidate` | — | Aucun rapprochement de forme proche détecté dans le contrôle ; candidate distincte. |
| L57L70-SNK-060 | `jewo` | Se dépêcher, faire vite | `variante_deja_declaree` | SNK-LEX-2743:jawo | SNK-LEX-2743 jawo déclare déjà jewo comme variante ; sens compatible. |
| L57L70-SNK-061 | `jigijappe` | Bégayer | `graphie_a_verifier` | — | SNK-LEX-2794 jigijapa = bégayer ; SNK-LEX-2796 jigijape = fait de bégayer. Vérifier la gémination pp. |
| L57L70-SNK-063 | `joppa` | Commencer quelque chose | `graphie_a_verifier` | — | SNK-LEX-2873 jopa = commencer ; référent valide joppa et joppe comme formes distinctes. Ne pas fusionner. |
| L57L70-SNK-064 | `joppe` | Commencer | `nouvelle_entree_candidate` | — | Sens commencer validé ; ne pas assimiler automatiquement à jopa/joppa. |
| L57L70-SNK-067 | `tene` | Front | `nouvelle_entree_candidate` | — | Aucun rapprochement pertinent identifié ; conserver comme candidate. |
| L57L70-SNK-069 | `xume` | Joue | `variante_deja_declaree` | SNK-LEX-0289:xoume | SNK-LEX-0289 xoume déclare xume comme variante ; sens joue identique. |
| L57L70-SNK-071 | `xanne` | Cou ; voix ; langage ; langue | `variante_deja_declaree` | SNK-LEX-0293:xanné | SNK-LEX-0293 xanné déclare xanne comme variante pour cou ; autres sens (voix, langage, langue) validés par le référent. |
| L57L70-SNK-078 | `jin-xulle` | Cigogne | `nouvelle_entree_candidate` | — | Forme et sens cigogne validés ; garder distinct de jinme (oiseau échassier). |
| L57L70-SNK-088 | `xaye` | Frais | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé par la forme seule. |
| L57L70-SNK-094 | `xanma` | Dessus | `variante_deja_declaree` | SNK-LEX-3019:kanma | SNK-LEX-3019 kanma déclare xanma comme variante ; sens dessus/sur identique. |
| L57L70-SNK-095 | `tinne` | Derrière (d'un animal, d'une personne) ; tronc d'arbre | `nouvelle_entree_candidate` | — | Aucun rapprochement pertinent confirmé ; conserver les deux sens fournis (arrière / tronc). |
| L57L70-SNK-097 | `yo` | Oui | `variante_deja_declaree` | SNK-LEX-5527:yobo | SNK-LEX-5527 yobo déclare yo comme variante ; sens oui identique. |
| L57L70-SNK-098 | `yogo` | Un certain | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé. |
| L57L70-SNK-101 | `baawo (var. bawoni)` | Parce que, car | `nouvelle_entree_candidate` | — | Forme composée avec variante fournie ; préserver littéralement baawo et bawoni, sans normalisation. |
| L57L70-SNK-105 | `bane` | Chez | `graphie_a_verifier` | — | SNK-LEX-0211 banŋe = chez/vers/côté ; sens proche mais graphie n/ŋ à vérifier. |
| L57L70-SNK-109 | `tugume` | Cadet | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé. |
| L57L70-SNK-110 | `aliyatiime` | Orphelin | `nouvelle_entree_candidate` | — | Aucun rapprochement pertinent détecté ; conserver la forme fournie. |
| L57L70-SNK-111 | `aaxi` | Frères et sœurs | `graphie_a_verifier` | — | SNK-LEX-0873 waxi et SNK-LEX-4942 waaxi = frère/sœur ; initiale a/w à vérifier avec le référent. |
| L57L70-SNK-112 | `yaxi` | Marié(e) | `graphie_a_verifier` | — | SNK-LEX-5457 yaxu = mariage/lien conjugal et SNK-LEX-0072 yexi = marier ; état « marié(e) » à distinguer. |
| L57L70-SNK-113 | `bucce` | Jeune | `graphie_a_verifier` | — | SNK-LEX-0264 bucine = petit/peu/jeune ; graphie différente, sens proche. buccene reste distinct. |
| L57L70-SNK-115 | `jonke` | Prix | `graphie_a_verifier` | — | SNK-LEX-2855 jonko = prix/valeur ; sens identique, finale e/o à vérifier. |
| L57L70-SNK-116 | `tone` | Amende | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé. |
| L57L70-SNK-118 | `baraaje` | Grâce divine | `graphie_a_verifier` | — | SNK-LEX-0213 baraji = grâce divine/bénédiction ; SNK-LEX-0214 barake = bénédiction. Forme candidate à préserver. |
| L57L70-SNK-120 | `hadama` | Adam | `graphie_a_verifier` | — | SNK-LEX-2528 Haadama = Adam ; longueur vocalique à vérifier. |
| L57L70-SNK-123 | `xaranne` | Étude, leçon | `graphie_a_verifier` | — | SNK-LEX-5143 xaranŋe = lecture/étude/enseignement ; vérifier la graphie ŋ. |
| L57L70-SNK-124 | `xarannaana` | Étudiant | `graphie_a_verifier` | — | SNK-LEX-5142 xaranŋaana = celui qui apprend ; vérifier la graphie ŋ et le sens étudiant. |
| L57L70-SNK-125 | `xarawunde` | Enseignant | `graphie_a_verifier` | — | SNK-LEX-5145 xaranŋunde = enseignement ; le candidat signifie enseignant, catégorie/sens à ne pas confondre. |
| L57L70-SNK-127 | `teppu` | Chaussure | `nouvelle_entree_candidate` | — | Aucun rapprochement pertinent identifié ; conserver comme candidate. |
| L57L70-SNK-130 | `jonu` | La première culture | `sens_a_documenter` | — | SNK-LEX-2885 joŋu = alliance/labour ; forme proche mais sens première culture différent. Ne pas fusionner. |
| L57L70-SNK-133 | `gacce` | Honte | `graphie_a_verifier` | — | SNK-LEX-2282 gace = honte/déshonneur ; vérifier la gémination cc. |
| L57L70-SNK-134 | `buga` | Vanité | `nouvelle_entree_candidate` | — | Aucun rapprochement sémantique suffisamment étayé. |
| L57L70-SNK-135 | `bexiile` | Avare | `nouvelle_entree_candidate` | — | Aucun rapprochement pertinent identifié ; conserver comme candidate. |
| L57L70-SNK-136 | `toxono` | Laisser | `nouvelle_entree_candidate` | — | Forme distincte de toxo ; sens laisser validé par le référent. |
| L57L70-SNK-137 | `gaga` | Vendre | `graphie_a_verifier` | — | SNK-LEX-0179 gage = vendre ; sens identique mais forme gaga validée. Vérifier la finale, sans fusion. |
| L57L70-SNK-138 | `buccene` | Les plus jeunes | `graphie_a_verifier` | — | SNK-LEX-0264 bucine = jeune ; le référent distingue bucce (jeune) et buccene (les plus jeunes). Préserver les deux formes. |

## Décisions conservatoires

- Les variantes déjà déclarées (`jonge`, `tawo`, `jewo`, `xume`, `xanne`, `xanma`, `yo`) ne doivent pas générer une seconde fiche active automatiquement.
- Les formes impliquant `ŋ`, `ñ`, les consonnes géminées et les alternances vocaliques restent intactes jusqu'à validation orthographique.
- `joppa` et `joppe` restent distinctes, conformément à la consigne du référent.
- `jinme` (« oiseau échassier ») et `jin-xulle` (« cigogne ») restent distinctes.
- `bucce` (« jeune ») et `buccene` (« les plus jeunes ») restent distinctes.
- `toxono` (« laisser ») reste distinct de `toxo` (« nom individuel »).
- `gaga` (« vendre ») reste la forme fournie par le référent ; ne pas la remplacer par `gage` sans arbitrage.
- Les entrées proposées comme nouvelles restent candidates. Aucun changement au lexique actif, à la grammaire ou aux audios validés n'est autorisé par ce rapport.

## Suite

Faire valider en priorité les rapprochements orthographiques à forte proximité et les différences de catégories/sens. Après arbitrage, préparer des modifications ciblées des fiches actives ou de nouvelles fiches, avec identifiants, provenance et exemples authentiques.
