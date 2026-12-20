# Groupes d’apprentissage soninké — Sénégal, lot initial

Ce lot structure les groupes déjà collectés pour l’intégration dans SoninkeGPT.

- 272 fiches candidates : 162 entrées lexicales et 110 phrases/exemples.
- Les formes brutes du lot conservent leur graphie d’origine. À l’affichage dans l’application, la normalisation contrôlée convertit ɲ en ñ et conserve ŋ ; les données brutes ne sont pas réécrites.
- Les variantes connues sont regroupées dans le champ variantes lorsqu’elles ont été explicitement indiquées.
- Les deux sens de « O n katta kaane » restent deux fiches distinctes.
- Les métadonnées de traçabilité (source_id, ref) restent dans le fichier de travail et ne sont pas copiées dans les objets de réponse de l’application.
- Tous les éléments sont initialement marqués a_verifier. Une présence dans une source documentaire n’équivaut pas à une validation linguistique par le référent.
- Les éléments en attente restent consultables comme candidats, mais ne sont pas injectés dans les leçons certifiées de l’Académie. Ils ne deviennent éligibles qu’après validation linguistique.

Les éléments sans traduction française suffisamment établie dans les groupes reçus (notamment plusieurs objets, nombres et repères temporels) ne sont pas ajoutés artificiellement. Ils restent à compléter lors du traitement des groupes suivants.

Le dépouillement des leçons de nombres, objets, lieux et temps a permis de compléter les traductions françaises manquantes : nombres cardinaux de 1 à 20, objets usuels, lieux, jours de la semaine et expressions temporelles. Les formes OCR illisibles ne sont pas ajoutées. Le zéro kaaduuro reste marqué comme attribution à revérifier.


## Graphie de sortie

Au chargement, l’application normalise les formes affichées vers la graphie sénégalaise : ɲ devient ñ et ŋ est conservé. Cette règle couvre les lemmes, variantes, phrases, répertoire de phrases et libellés audio ; les clés de recherche restent compatibles avec les anciennes graphies. Les données documentaires brutes ne sont pas réécrites.


## Arbitrage des formes déjà présentes

Lors de l’intégration, une fiche dont la forme soninkée existe déjà dans le lexique avec une glose différente reste dans le lot interne de revue et n’est pas ajoutée comme seconde entrée publique. Une glose identique enrichit l’entrée existante avec ses variantes. Une nouvelle forme sans collision est intégrée avec le statut « à vérifier ». Cette règle évite de transformer automatiquement une différence de traduction en homonymie ; seul un arbitrage linguistique peut autoriser des sens distincts sous une même forme.
