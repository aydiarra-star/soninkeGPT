# Audit du lexique et état réel des leçons de l’Académie — 20 décembre 2026

## Périmètre et méthode

Audit des fichiers du lexique, de la mémoire audio, des phrases parallèles, de la référence grammaticale et du programme de l’Académie.

Les comptages ci-dessous utilisent la normalisation exacte de l’Académie (Unicode NFC, casse, apostrophes et séparateurs), puis le filtre prudent de statuts. Le filtre de statuts ne remplace pas le contrôle d’attestation exécuté par l’application : il indique seulement les entrées qui ne sont pas explicitement marquées comme candidates, externes à vérifier ou ambiguës.

Les leçons thématiques les mieux couvertes utilisent désormais des listes de formes explicites. Les autres leçons utilisent des mots français entiers et non des sous-chaînes. Une forme repérée ne constitue pas à elle seule une phrase modèle, une règle grammaticale ou un dialogue validé.

## 1. État quantitatif du lexique

| Indicateur | Nombre |
| --- | ---: |
| Lignes du lexique | 5 570 |
| Formes distinctes avec la normalisation exacte de l’Académie | 5 570 |
| Formes écartées par le filtre de statuts existant (candidats, sources externes à vérifier, etc.) | 3 707 |
| Formes à statut ambigu qui passaient l’ancien filtre général | 14 |
| Formes qui passent le filtre prudent de l’Académie | 1 849 |
| Enregistrements audio dans la mémoire vocale | 1 735 |
| Formes retenues avec un audio dont au moins un sens correspond à la traduction lexicale | 690 |

Une normalisation linguistique plus agressive (suppression des diacritiques et rapprochement de certaines graphies) regroupe 12 paires ou variantes qui restent distinctes avec la normalisation stricte de l’application. Elles ne sont donc pas fusionnées automatiquement.

Les 1 849 formes ne sont pas toutes prêtes à enseigner. Certaines sont des variantes, des formes dérivées, des entrées polysémiques ou des formes dont la définition française est encore à valider.

### Statuts ambigus détectés

| Statut | Formes |
| --- | ---: |
| `non_resolu_a_documenter` | 7 |
| `atteste_selon_referent_a_concilier` | 3 |
| `variante_probable_non_validee` | 2 |
| `forme_non_attestee_a_reexaminer` | 1 |
| `hypothese_lexicale_a_valider` | 1 |
| **Total** | **14** |

Un filtre complémentaire limité à l’Académie écarte désormais ces statuts. Le moteur conversationnel, le lexique source, les audios et les autres sections ne sont pas modifiés par cette protection.

## 2. Couverture réelle des 29 leçons débutantes

Les nombres indiquent les formes effectivement sélectionnées pour la leçon et le nombre d’enregistrements dont le gloss contient au moins une traduction commune avec l’entrée lexicale, selon la règle de concordance de l’Académie. Les fiches fondamentales (alphabet, identité, pronoms, nombres) sont comptées séparément lorsqu’elles utilisent leurs tableaux dédiés.

| Leçon | Formes sélectionnées | Audios concordants | État |
| --- | ---: | ---: | --- |
| Lire les voyelles | 0 | 0 | Fiche alphabet dédiée |
| Lire les consonnes | 0 | 0 | Fiche alphabet dédiée |
| Former et lire des syllabes | 0 | 0 | Validation phonologique nécessaire |
| Voyelles longues, consonnes doubles et tons | 0 | 0 | Comparaisons audio et validation nécessaires |
| Compter et reconnaître les nombres | 0 | 0 | Tableau dédié ; série incomplète |
| Dire son prénom et son nom | 0 | 0 | Fiche identité dédiée |
| Saluer et prendre des nouvelles | 0 | 0 | Pas de salutations complètes prêtes |
| Politesse et vie sociale | 1 | 0 | Un terme de remerciement ; pas de dialogue |
| Les pronoms personnels | 24 | 6 | Entrées présentes, mais orthographes à réconcilier avant évaluation |
| Présenter une autre personne | 4 | 1 | Trois termes sélectionnés ; exemples de présentation manquants |
| La famille et les liens de parenté | 5 | 1 | Première fiche utilisable |
| Décrire une personne | 0 | 0 | Sélection suspendue : catégories trop hétérogènes |
| La maison et les objets du quotidien | 7 | 4 | Première fiche utilisable |
| Les aliments et les repas | 10 | 7 | Première fiche utilisable |
| Le corps et les besoins essentiels | 6 | 0 | Vocabulaire de parties du corps ; audio à enrichir |
| Les jours et les moments de la journée | 1 | 0 | Une forme temporelle ; série insuffisante |
| Le village, la ville et les lieux | 5 | 0 | Vocabulaire sélectionné ; audio à enrichir |
| Demander et comprendre un chemin | 0 | 0 | Pas de modèles spatiaux complets prêts |
| Le marché et les achats | 5 | 1 | Vocabulaire de base ; pas de prix ni de dialogue inventés |
| Les verbes fréquents | 12 | 10 | Noyau initial sélectionné au lieu d’une liste de 247 formes |
| Construire une phrase simple | 0 | 0 | Phrases complètes validées nécessaires |
| Parler d’une action en cours ou à venir | 0 | 0 | Exemples complets nécessaires |
| Dire non et exprimer la négation | 0 | 0 | Paires affirmatives/négatives nécessaires |
| Poser des questions simples | 2 | 1 | Deux formes interrogatives sélectionnées ; modèles de questions manquants |
| Exprimer l’appartenance | 0 | 0 | Constructions complètes nécessaires |
| Singulier et pluriel | 0 | 0 | Paires de noms au singulier/pluriel nécessaires |
| Lire un court texte guidé | 0 | 0 | Aucun texte public prêt identifié |
| Tenir un premier dialogue | 0 | 0 | Aucune séquence de répliques validée identifiée |
| Révision et bilan du niveau débutant | 0 | 0 | À construire à partir des unités validées |

### Fiches thématiques construites dans la première tranche

- **Famille :** `baaba` (père/papa), `koré` (famille), `yaké` (épouse), `gida` (grand frère/grande sœur), `kaawu` (oncle maternel).
- **Maison :** `baafe` (battant de porte), `ka` (maison), `kinŋu` (cuisine), `konpe` (case/chambre), `bahaade` (drap/couvre-lit), `bahe` (antichambre/vestibule), `bojon` (chaume de couverture).
- **Repas :** `yige` (manger), `mini` (boire), `baase` (repas d’accueil), `xati` (lait), `bandi` (premier lait après la mise bas), `kuca` (riz ou couscous sans sauce), `maro ke` (le riz), `yigandé` (alimentation/nourriture), `bajungu` (mil ou maïs bouilli), `xati ke` (le lait).
- **Marché :** `gage` (vendre), `saxa` (marché), `gaaga` (vendre/montrer sa marchandise), `jaati` (quantité), `jonko` (prix/valeur).

Les listes thématiques sont sélectionnées par forme exacte dans le corpus ; elles ne sont pas générées par rapprochement approximatif du français. La fiche « Présenter une autre personne » inclut aussi `lemine ke` (« l’enfant »), avec son audio concordant. Les formes non retenues restent dans le lexique, mais ne sont pas ajoutées artificiellement aux cours.

### Contrôle de concordance audio

Les audios sont proposés uniquement lorsqu’au moins un sens clairement séparé dans leur gloss correspond à la traduction de l’entrée lexicale. Trois conflits distincts sont masqués dans l’Académie et signalés « Audio à vérifier » :

- `yige` : gloss audio « être mangé / manger (être) », gloss lexical « manger » ;
- `saxa` : gloss audio « lit, couchette », gloss lexical « marché » ;
- `wori` : gloss audio « bouillir, bouillonner », gloss lexical « voir ».

Les autres gloss plus riches (synonymes ou sens additionnels séparés) restent utilisables lorsqu’ils contiennent clairement le sens enseigné. Les fichiers ne sont ni supprimés ni modifiés.

## 3. Qualité des définitions

| Indicateur | Total |
| --- | ---: |
| Entrées avec une définition renseignée | 1 483 |
| Entrées sans définition renseignée | 4 087 |
| Formes passant le filtre prudent de statuts | 1 849 |
| Parmi elles, avec définition renseignée | 772 |
| Parmi elles, sans définition renseignée | 1 077 |

Parmi les 772 définitions des formes retenues : 337 sont marquées « rédigée à valider », 328 sont des formes dérivées, 92 sont à clarifier, 14 sont validées par le référent et 1 attend une validation audio. Une traduction française présente dans le lexique ne doit donc pas être confondue avec une définition pédagogique complète.

Le rapport antérieur `docs/DEFINITIONS-LEXIQUE.md` porte sur un instantané plus ancien et ne décrit pas l’état actuel du lexique.

## 4. Pronoms : divergence à résoudre avant d’étendre le cours

La fiche Académie affiche actuellement deux séries de pronoms, tandis que le fichier dédié aux pronoms explicitement validés contient une autre série de six formes (`In`, `An`, `A`, `O`, `I`, `Iku`). La référence grammaticale structurée contient également ses propres formes et distinctions.

Ces ressources ne doivent pas être fusionnées automatiquement. La leçon de pronoms ne doit pas recevoir de nouveaux exemples, d’exercices de production ni de correction automatique tant que le référent linguistique n’a pas réconcilié les graphies et leurs emplois. Les contenus existants ne sont pas réécrits dans cette tranche.

## 5. Phrases, lecture et dialogues : blocage documentaire

Le fichier `data/source/soninke-samples.jsonl` contient 573 paires soninké/français, mais aucune ne constitue actuellement un lot complet prêt à publier dans l’Académie :

- 565 paires retenues par audit indépendant, avec licence de redistribution encore à confirmer ;
- 5 paires dont la source n’a pas été revalidée indépendamment ;
- 3 paires dont la traduction française n’est pas validée et dont la licence reste à confirmer ;
- aucun audio associé dans ce fichier.

Ces phrases peuvent guider le travail interne de validation, mais elles ne doivent pas être transformées en exercices, textes ou dialogues publics avant validation linguistique et clarification des droits de réutilisation.

La référence grammaticale contient des structures utiles (pronoms, marqueurs temporels/aspectuels, négation et paradigmes). Elle ne remplace pas des exemples complets confirmés pour construire les leçons.

## 6. Prochaines priorités

1. Faire valider les traductions audio discordantes (`yige`, `mini`, `xati`, `saxa`) sans supprimer les enregistrements.
2. Enrichir les quatre premières fiches thématiques avec de nouveaux mots uniquement après contrôle de la traduction, du statut et de l’audio.
3. Réconcilier les séries de pronoms et leurs graphies avec le référent linguistique.
4. Compléter les séries de nombres sans déduire les formes manquantes.
5. Obtenir des phrases complètes confirmées pour l’ordre des mots, les temps, la négation, les questions et la possession.
6. Valider des dialogues et textes courts, ainsi que les droits de réutilisation, avant leur publication.
7. Ne pas mesurer la progression pédagogique au seul nombre de mots mémorisés.

## Conclusion

La première tranche permet maintenant d’ouvrir des fiches de vocabulaire plus propres pour la famille, la maison, les repas et le marché, avec exercices générés à partir des formes sélectionnées. Le filtrage thématique ne confond plus les mots français qui ne diffèrent que par une sous-chaîne, et les audios dont le gloss ne correspond pas sont retenus pour vérification plutôt que joués automatiquement.

Les cours de lecture suivie, de dialogue et de grammaire productive restent en attente de modèles complets validés. Aucun mot, aucune phrase, aucun prix ni dialogue n’est inventé pour donner artificiellement l’impression qu’une leçon est complète.

Aucune source, citation ou bibliographie ne doit apparaître dans l’interface apprenant.
