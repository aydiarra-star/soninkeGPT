# Audit du lexique pour l’Académie Soninké — 20 décembre 2026

## Périmètre et méthode

Audit en lecture seule du lexique `data/source/lexique-soninke-fr-base.csv`, de la mémoire audio `data/voice-memory.json`, des phrases parallèles `data/source/soninke-samples.jsonl`, de la référence grammaticale `data/grammaire/soninke.yaml` et du programme `BEGINNER_CURRICULUM`.

Les nombres ci-dessous décrivent l’état des fichiers sur la branche de travail au 20 décembre 2026. Ils ne signifient pas que chaque entrée peut devenir une leçon. Pour les formes lexicales, l’audit applique la normalisation d’attestation de l’application (casse, diacritiques, ñ/ɲ, apostrophes) et distingue les statuts qui sont explicitement confirmés des statuts candidats ou ambigus.

Les comptages thématiques sont indicatifs : ils utilisent les mots français entiers des thèmes et les motifs de catégorie déjà déclarés dans le programme. Une correspondance lexicale ne prouve ni la pertinence pédagogique de l’entrée, ni l’existence d’un exemple grammatical ou d’un dialogue.

## 1. État quantitatif du lexique

| Indicateur | Nombre |
| --- | ---: |
| Lignes du lexique | 5 570 |
| Formes distinctes après normalisation de l’application | 5 558 |
| Doublons normalisés | 12 |
| Formes dont le statut est accepté par le filtre d’attestation existant | 1 858 |
| Formes avec statut déjà écartées par le filtre d’attestation existant (candidats, sources externes et statuts à vérifier) | 3 700 |
| Formes supplémentaires à statut ambigu, désormais écartées dans l’Académie | 14 |
| Formes retenues par le filtre prudent de l’Académie | 1 844 |
| Enregistrements audio dans la mémoire vocale | 1 735 |
| Formes lexicales retenues avec audio correspondant | 721 |

Les 1 844 formes retenues ne sont pas toutes des contenus pédagogiques prêts à enseigner : certaines sont polysémiques, certaines sont des formes dérivées, des marqueurs grammaticaux ou des entrées qui demandent un tri sémantique.

### Statuts ambigus détectés

Le contrôle générique d’attestation acceptait encore 14 formes malgré leur statut incertain :

| Statut | Formes |
| --- | ---: |
| `non_resolu_a_documenter` | 7 |
| `atteste_selon_referent_a_concilier` | 3 |
| `variante_probable_non_validee` | 2 |
| `forme_non_attestee_a_reexaminer` | 1 |
| `hypothese_lexicale_a_valider` | 1 |
| **Total** | **14** |

Un filtre complémentaire limité à l’Académie écarte désormais ces statuts. Le moteur conversationnel et les autres sections de l’application ne sont pas modifiés par cette correction. Les statuts confirmés et le contrôle d’attestation déjà existant restent requis.

## 2. Couverture des 29 leçons débutantes

Les nombres de cette table sont des formes candidates retenues après filtre prudent, trouvées par correspondance de termes français entiers et/ou par le motif de catégorie existant. La colonne audio indique les formes qui ont une correspondance dans la mémoire vocale. Ces chiffres sont des inventaires à trier, pas des effectifs de mots à enseigner tels quels.

| Leçon | Formes repérées | Avec audio | État pédagogique |
| --- | ---: | ---: | --- |
| Lire les voyelles | 0 | 0 | Fiche alphabet distincte ; exemples à contrôler séparément |
| Lire les consonnes | 0 | 0 | Fiche alphabet distincte ; exemples à contrôler séparément |
| Former et lire des syllabes | 0 | 0 | À construire avec validation phonologique |
| Voyelles longues, consonnes doubles et tons | 0 | 0 | Nécessite écoute comparative et validation par locuteur |
| Compter et reconnaître les nombres | 0 | 0 | Fiche dédiée : 12 valeurs/formes confirmées, série incomplète |
| Dire son prénom et son nom | 2 | 2 | Base utilisable : toxo, janmu et formulations de présentation |
| Saluer et prendre des nouvelles | 16 | 2 | Partiel ; vérifier les actes de parole et les réponses |
| Politesse et vie sociale | 11 | 0 | Partiel ; plusieurs entrées demandent un tri de sens et de contexte |
| Les pronoms personnels | 19 | 13 | Bonne base ; enseigner séparément les deux séries |
| Présenter une autre personne | 66 | 6 | Trop hétérogène ; tri sémantique indispensable |
| Famille et parenté | 24 | 4 | Base partielle ; vérifier les relations de parenté et polysémies |
| Décrire une personne | 88 | 4 | Catégorie trop large ; isoler les adjectifs réellement descriptifs |
| Maison et objets du quotidien | 20 | 3 | Base partielle ; enrichir les objets et lieux usuels |
| Aliments et repas | 25 | 18 | Meilleure couverture audio ; distinguer aliments, repas et actions |
| Corps et besoins essentiels | 22 | 3 | Partiel ; séparer anatomie, états et besoins |
| Jours et moments de la journée | 13 | 5 | Partiel ; compléter les repères temporels confirmés |
| Village, ville et lieux | 43 | 4 | Tri nécessaire entre lieux, toponymes et emplois secondaires |
| Directions et chemins | 19 | 1 | Trop peu d’audio ; construire des exemples spatiaux validés |
| Marché et achats | 14 | 4 | Vocabulaire de base ; dialogues et prix non prêts |
| Verbes fréquents | 768 | 410 | Inventaire trop vaste ; sélectionner les verbes réellement prioritaires |
| Construire une phrase simple | 0 | 0 | Nécessite des phrases complètes validées |
| Action en cours ou à venir | 14 | 2 | Référence grammaticale disponible ; exemples à convertir en leçon |
| Négation | 13 | 1 | Marqueurs disponibles ; vérifier des paires affirmatif/négatif |
| Questions simples | 68 | 15 | Nombre gonflé par des correspondances lexicales ; trier les vrais interrogatifs |
| Appartenance | 10 | 4 | Base limitée ; compléter avec des constructions confirmées |
| Singulier et pluriel | 51 | 13 | Des mots isolés ne suffisent pas : il faut des paires attestées |
| Lire un court texte guidé | 0 | 0 | Aucun texte public prêt identifié dans ce périmètre |
| Tenir un premier dialogue | 0 | 0 | Aucun dialogue public prêt identifié dans ce périmètre |
| Révision et bilan | 0 | 0 | À générer à partir des leçons et évaluations réellement validées |

### Fiches fondamentales séparées du lexique thématique

- **Alphabet :** la fiche dédiée affiche 26 lettres (5 voyelles, 21 consonnes) avec des exemples. Le comptage thématique ci-dessus ne mesure pas cette fiche ; les exemples doivent rester soumis à la validation de prononciation et de sens.
- **Numération :** la fiche dédiée contient 12 valeurs confirmées : 1, 2, 3, 4, 5, 10, 20, 40, 60, 100, 200 et 1 000. Les nombres 6 à 9 et plusieurs intermédiaires ne doivent pas être complétés par déduction.
- **Identité :** les formulations déjà présentes sont conservées sans reformulation automatique.
- **Pronoms :** la ressource grammaticale structurée distingue les séries brève et longue ; ne pas présenter ces séries comme interchangeables.

## 3. Qualité des définitions

| Indicateur | Total |
| --- | ---: |
| Formes distinctes avec une définition renseignée | 1 471 |
| Formes distinctes sans définition renseignée | 4 087 |
| Formes retenues par le filtre prudent de l’Académie | 1 844 |
| Parmi ces formes, avec définition renseignée | 767 |
| Parmi ces formes, sans définition renseignée | 1 077 |

Parmi les 767 définitions des formes retenues : 337 sont marquées « rédigée à valider », 328 sont dérivées par règle, 92 sont à clarifier, 9 sont validées par le référent et 1 attend une validation audio. Une traduction française présente dans le lexique ne doit donc pas être confondue avec une définition pédagogique complète ou une explication grammaticale validée.

Le rapport antérieur `docs/DEFINITIONS-LEXIQUE.md` porte sur un instantané plus ancien de 1 442 entrées ; ses totaux ne décrivent pas le fichier actuel de 5 570 lignes.

## 4. Phrases, lecture et dialogues : blocage documentaire

Le fichier `data/source/soninke-samples.jsonl` contient 573 paires soninké/français, mais aucune ne constitue actuellement un lot complet prêt à publier dans l’Académie :

- 565 paires retenues par audit indépendant, avec licence de redistribution encore à confirmer ;
- 5 paires dont la source n’a pas été revalidée indépendamment ;
- 3 paires dont la traduction française n’est pas validée et dont la licence reste à confirmer ;
- aucun audio associé dans ce fichier.

Ces phrases peuvent guider le travail interne de validation, mais elles ne doivent pas être transformées en exercices, textes ou dialogues publics avant validation linguistique et clarification des droits de réutilisation. La mémoire audio contient des mots isolés ; elle ne remplace pas l’audio de dialogues.

La référence grammaticale `data/grammaire/soninke.yaml` contient déjà des structures utiles (pronoms, marqueurs temporels/aspectuels, négation et paradigmes). Elle constitue une base de conception, mais les leçons doivent être construites autour d’exemples complets validés, et non à partir de règles abstraites seules.

## 5. Classement des niveaux : ne pas confondre heuristique et niveau pédagogique

Le classement automatique actuel attribue les formes retenues ainsi :

| Classe calculée | Formes |
| --- | ---: |
| Débutant | 512 |
| Élémentaire | 866 |
| Intermédiaire | 252 |
| Avancé | 205 |
| Maîtrise | 9 |

Ce classement repose principalement sur la catégorie lexicale et le nombre de mots de la forme. Il n’a pas été validé comme progression pédagogique ou CECRL. Il ne doit donc pas décider seul de l’ordre d’enseignement. Les niveaux supérieurs doivent être construits à partir de compétences, de prérequis, de corpus thématiques et de tâches validées.

## 6. Priorités de développement

1. **Sécuriser les statuts** : appliquer le filtre Academy-only aux 14 statuts ambigus détectés ; conserver les candidats en attente hors des exercices.
2. **Nettoyer les thèmes** : revoir les entrées de « personnes », « description », « questions », « lieux » et « singulier/pluriel » ; les correspondances automatiques ne suffisent pas.
3. **Construire des unités lexicales courtes** : identité, pronoms, famille, maison, repas, corps, temps, lieux et marché, avec traduction et audio lorsqu’il existe.
4. **Réduire le module des verbes** : sélectionner un noyau fréquent et utile au lieu d’exposer les 768 formes candidates comme une seule leçon.
5. **Convertir la grammaire en leçons** : présent/progressif, futur, négation, questions et possession, avec plusieurs exemples complets confirmés pour chaque règle.
6. **Obtenir les validations manquantes** : phrases, dialogues, textes courts, formes numérales manquantes, prononciations et droits de réutilisation.
7. **Créer les évaluations de niveau** seulement après stabilisation des unités ; ne pas débloquer un niveau sur le seul nombre de mots appris.

## Conclusion

Le projet possède une base lexicale importante, mais le volume brut surestime la matière immédiatement enseignable. Le niveau débutant dispose déjà de quelques noyaux solides (identité, pronoms, repas et une partie du vocabulaire quotidien), tandis que les cours de lecture suivie, de dialogue et plusieurs points grammaticaux nécessitent encore des exemples complets validés. Les niveaux élémentaire à maîtrise sont des plans pédagogiques, pas encore des cours complets.

Aucun contenu de ce rapport interne, aucune source et aucun statut de validation ne doit être affiché comme référence documentaire dans l’interface apprenant.
