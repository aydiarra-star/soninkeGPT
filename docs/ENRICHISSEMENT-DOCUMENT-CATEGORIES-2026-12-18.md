# Enrichissement du lexique depuis « Mots soninké.docx »

Date : 2026-12-18

## Bilan de l'extraction

**État de l'intégration applicative au 22 décembre 2026 :** les 489 fiches candidates sont conservées dans un fichier séparé et chargées par l'application avec un statut de revue. Les entrées validées du lexique principal ne sont pas écrasées. Les 293 collisions sont maintenues dans un registre d'arbitrage.
- Entrées brutes extraites : 925
- Entrées uniques après suppression des répétitions exactes : 892
- Déjà présentes avec glose identique : 108
- Correspondances avec gloses/sens divergents, isolées pour arbitrage : 293
- Nouvelles entrées candidates extraites et conservées dans `data/candidates/document-2026-12-18.csv` : 485, plus une troisième devinette restaurée depuis la page 23, ainsi que trois proverbes omis de la page 18 du document (489 au total).
- Entrées explicitement marquées « à vérifier / à préciser » : 22 (à recompter après revue complète du document)
- Formes uniques sans audio exact identifié dans le manifeste historique et la mémoire vocale : 485
- Premier lot de génération préparé dans la file existante : 100 formes (workflow OmniVoice avec voix de référence, après fusion de cette PR).
- Formes restant à traiter après ce premier lot : 385.

## Catégories intégrées
- `adjectif_couleur` : 2
- `expression` : 19
- `expression_devinette` : 2 dans l'extraction initiale ; la troisième devinette retrouvée page 23 est restaurée séparément dans le registre candidat (3 au total).
- `expression_emotion` : 4
- `expression_etat` : 28
- `expression_famille` : 1
- `expression_identite` : 24
- `expression_proverbe` : 29
- `expression_salutation` : 42
- `mot_outil` : 1
- `nom_agriculture` : 36
- `nom_animal` : 25
- `nom_commerce` : 11
- `nom_divers` : 10
- `nom_ecole` : 26
- `nom_emotion` : 8
- `nom_famille` : 9
- `nom_institution` : 7
- `nom_lieu_temps` : 15
- `nom_metier` : 25
- `nom_nature` : 6
- `nom_objet` : 40
- `nom_religion` : 18
- `nom_sante` : 9
- `nom_vetement` : 1
- `nombre_temps` : 63
- `particule_grammaticale` : 5
- `partie_du_corps` : 7
- `verbe` : 12

## Règles de prudence
- Les nouvelles entrées sont conservées dans un registre distinct `data/candidates/document-2026-12-18.csv`, chargé dans l'index de recherche avec le statut `candidat_document_a_verifier`. Elles sont consultables, mais ne sont pas déclarées attestées/validées par le référent.
- Les variantes séparées par « / » sont conservées dans le champ `variantes`.
- Les répétitions internes d'une même forme sont fusionnées en conservant les sens. Le proverbe contenant « tanmu do karago » est conservé comme phrase complète, distincte du nombre « quinze ».
- Les 293 correspondances de sens/gloses différentes ne sont pas écrasées : elles sont consignées dans `data/reports/collisions-mots-document-2026-12-18.csv` pour arbitrage.
- Les audios existants ne sont pas remplacés. Les formes sans correspondance exacte sont consignées dans `data/source/audio-queue-mots-document-2026-12-18.csv`.
- Aucun audio n'est généré automatiquement. Les nouveaux enregistrements doivent utiliser la voix du référent et être écoutés/validés avant association.
- Les proverbes, devinettes et phrases-témoins sont importés comme expressions distinctes, sans compléter les traductions manquantes.


## Audits complémentaires
- `data/reports/audit-fidelite-proverbes-phrases-2026-12-18.md` : restauration des proverbes, phrases et devinettes tronqués depuis le document source.
- `data/reports/audit-verbes-complements-2026-12-18.md` : comparaison des compléments verbaux avec les entrées existantes et collisions 285–290, sans écrasement.
- `data/reports/audit-collisions-homographie-document-2026-12-18.md` : audit de sept collisions de forme (dont `na`, `xaabila`, `kanda` et `daara`) pour éviter les rapprochements sémantiques automatiques.
- `data/reports/arbitrage-manuel-collisions-mots-document-2026-12-18.csv` : registre prudent des 45 collisions grammaticales/polysémiques.
- `data/reports/audit-faux-positifs-triage-collisions-2026-12-18.md` : contrôle de la classe `repere_temporel_ou_calendrier`, avec trois faux positifs manifestes et cinq cas laissés à arbitrer.

- `data/reports/audit-statuts-sociaux-metiers-pouvoir-2026-12-18.md` : revue des collisions relatives aux statuts sociaux, métiers, fonctions politiques et institutions ; distinctions et nuances conservées sans fusion automatique.

- `data/reports/audit-vocabulaire-religieux-rites-2026-12-18.md` : revue des termes de prière, invocation, bénédiction, mosquée et interdit religieux ; nuances de sens et de catégorie conservées sans fusion automatique.

- `data/reports/audit-particules-document-vs-grammaire-2026-12-18.md` : comparaison des marqueurs du document avec le YAML grammatical confirmé ; divergences de portée documentées sans modifier les règles.

- `data/reports/audit-animaux-homonymies-document-2026-12-18.md` : revue des espèces, variantes régionales et homonymies du bloc animalier ; aucune espèce n'est assimilée par proximité.
- `data/reports/audit-emotions-morale-document-2026-12-18.md` : revue des émotions et nuances morales ; polysémie et différences de valence conservées.

- `data/reports/audit-commerce-echanges-document-2026-12-18.md` : revue des termes de commerce, crédit, dette et transactions ; divergences de rôles et d'homonymie conservées.

- `data/reports/audit-corps-sante-collisions-document-2026-12-18.md` : revue des collisions anatomiques et des noms de maladies ; variantes, niveaux de précision et diagnostics populaires conservés sans fusion.
- `data/reports/audit-agriculture-vetements-objets-collisions-document-2026-12-18.md` : revue des outils agricoles, terroirs, tissus, vêtements et objets ; homographies et divergences documentées sans mutation du lexique.
- `data/reports/audit-ecole-ecriture-apprentissage-collisions-document-2026-12-18.md` : revue des termes d'école, rôles pédagogiques, valence des verbes d'écriture et supports ; distinctions conservées sans fusion.
- `data/reports/audit-salutations-famille-identite-collisions-document-2026-12-18.md` : salutations, termes de parenté, statuts sociaux et questions d'identité ; formes interrogatives et sens concurrents conservés.
- `data/reports/audit-nombres-temps-mois-collisions-document-2026-12-18.md` : nombres cardinaux/ordinaux, moments de journée, saisons et mois grégoriens/lunaires ; écarts de calendrier et homonymies documentés sans normalisation.
- `data/reports/audit-verbes-mouvement-nature-meteo-couleurs-document-2026-12-18.md` : comparaison des verbes de mouvement et d'action, valences possibles, couleurs, animaux et phénomènes naturels/météorologiques ; collisions grammaticales et polysémies conservées sans fusion.
- `data/reports/audit-nature-animaux-complements-divers-2026-12-18.md` : contrôle complémentaire des espèces, matières, environnement, homographes et entrées diverses restantes ; aucune fusion ni mutation lexicale, incertitudes maintenues.

- `data/reports/audit-constructions-contextuelles-expressions-2026-12-18.md` : revue des phrases-témoins grammaticales, proverbes et devinettes comme unités contextuelles ; aucune segmentation, contraction, traduction ou règle grammaticale n'est inférée.
- `data/reports/audit-alternatives-ambiguities-livret-2026-12-18.md` : contrôle de la présentation des alternatives du livret ; gloses distinctes non fusionnées, « variante » réservé aux cas explicitement signalés, aucune équivalence linguistique inférée.
