# Audit ciblé — statuts sociaux, métiers et fonctions de pouvoir

Date : 2026-12-18  
Branche : `feat/mots-soninke-categories-2026-12-18`  
Base de comparaison : collisions documentaires consignées dans `data/reports/collisions-mots-document-2026-12-18.csv`.  
Périmètre : examiner les entrées concernant les statuts sociaux, les métiers, les fonctions politiques et les institutions. Cet audit classe les rapprochements documentaires ; il ne constitue pas une attestation linguistique indépendante.

## Cas à forte divergence ou à risque d'homonymie

| Forme documentaire | Glose du document | Glose lexicale rapprochée | Lecture prudente |
|---|---|---|---|
| `komo / kome` | Captif, esclave (sing. kome) | SNK-LEX-0851 : enfant | Divergence majeure entre statut social et terme de parenté/enfance. Conserver les deux sens comme candidats distincts ; vérifier forme, tons, morphologie et exemples. Ne pas remplacer « enfant ». |
| `botu / batu` | Assemblée, réunion, conseil | SNK-LEX-1383 : suivre, obéir, louer/adorer, devoir | La fonction institutionnelle n'est pas démontrée par les gloses verbales existantes. Vérifier si la forme nominale est dérivée, homonyme ou mal segmentée. |
| `fina / fune / funè` | Griot-laudeur des marabouts et des non-castés | SNK-LEX-2102 : noircir, devenir noir | Écart sémantique et catégorie grammaticale potentiellement différents. Ne pas fusionner ; contrôler les variantes et la transcription. |
| `deje` | Courtisan | SNK-LEX-1625 : groupement d'amis, grand rassemblement festif | Une proximité sociale est possible, mais « courtisan » n'est pas établi par « rassemblement ». Garder la nuance institutionnelle en attente d'exemples. |
| `barama` | Louer publiquement un chef ou un bienfaiteur | SNK-LEX-0384 : blesser gravement / marmite / faire les louanges | Le lexique contient déjà un sens proche, mais aussi d'autres sens. Conserver le sens attesté existant et documenter la construction, les compléments et la catégorie grammaticale ; ne pas créer de doublon automatique. |

## Cas de recouvrement partiel à documenter

| Forme documentaire | Glose du document | Glose lexicale rapprochée | Traitement |
|---|---|---|---|
| `faraba` | Titre de chef, ancien | SNK-LEX-1968 : titre du chef, femme/homme âgé, personne qui conseille un couple ou une personne âgée | Recouvrement substantiel. Garder la formulation détaillée du lexique ; vérifier si le document désigne un titre précis ou un rôle de conseil. |
| `fankama` | Titre lié au pouvoir (« propriétaire de la force », à vérifier) | SNK-LEX-1943 : maître, souverain, puissant, fonctionnaire | Sens voisins, mais la paraphrase étymologique du document est explicitement incertaine. Ne pas la transformer en définition validée. |
| `gesere / geseru / gesero / gasere` | Griot généalogiste | SNK-LEX-2367 : griot traditionnel | Le document précise une spécialisation. Conserver cette nuance comme candidat documentaire sans réduire la définition existante. |
| `moodini / moodi` | Marabouts, guides religieux, lettrés | SNK-LEX-3708 : marabout | Le document propose une extension de rôle ; vérifier si « guide religieux » et « lettré » sont des sens distincts ou des descriptions contextuelles. |
| `garanko / garanke / gara` | Cordonnier, travailleur du cuir | SNK-LEX-2333 : cordonnier, sellier, caste artisanale | Recouvrement élevé. Les variantes et la portée professionnelle doivent rester intactes ; aucune correction nécessaire sur la seule base de ce doublon. |
| `jaare / jaaru / jaaro` | Griot, musicien, historien, maître des cérémonies ; distinction explicitement signalée avec `jaara` | SNK-LEX-2642 : être guéri, être traité / griot | Le lexique contient déjà « griot » mais associe plusieurs sens. Respecter la distinction documentaire `jaare` / `jaara` ; demander une vérification des tons, de la forme et des exemples avant toute réorganisation de l'entrée. |

## Décisions

1. Aucune entrée du lexique n'est modifiée par cet audit.
2. Les cinq divergences fortes restent des alertes de désambiguïsation, pas des corrections automatiques.
3. Les six recouvrements partiels ne justifient pas de doublon : ils servent à préserver des nuances de rôle, de spécialisation ou de catégorie.
4. Les graphies, variantes, tons éventuels et catégories grammaticales doivent être contrôlés sur des exemples soninkés complets et par un référent compétent.
5. Les entrées issues du document restent au statut `candidat_document_a_verifier` tant qu'elles n'ont pas reçu une validation linguistique distincte.

## Conclusion

L'examen des statuts sociaux et métiers montre deux risques complémentaires : confondre des catégories éloignées (notamment `komo/kome` et `fina/fune/funè`) et effacer des spécialisations professionnelles derrière une glose plus générale (griot généalogiste, cordonnier, marabout, courtisan). Le bon traitement est de conserver la provenance et les nuances sans inventer d'équivalence ni écraser les sens déjà présents.
