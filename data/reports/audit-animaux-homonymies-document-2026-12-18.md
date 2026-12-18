# Audit ciblé — animaux et homonymies du document

Date : 2026-12-18  
Branche : `feat/mots-soninke-categories-2026-12-18`  
Base : collisions du bloc « Animaux » dans `data/reports/collisions-mots-document-2026-12-18.csv`.  
Nature : revue de cohérence des gloses et des risques de rapprochement ; aucune validation linguistique nouvelle.

## Cas à ne pas fusionner

| Forme documentaire | Sens animalier du document | Entrée rapprochée | Traitement |
|---|---|---|---|
| `fuuñe` | Insecte | SNK-LEX-2234 : albino | Divergence de domaine nette. Garder l'insecte comme candidat distinct ; vérifier la forme exacte, les tons et les exemples. |
| `gaja` | Rat (avec `ñiiñanbinne` comme autre forme proposée) | SNK-LEX-0783 : se battre | Homographie potentielle entre nom d'animal et verbe. Ne pas rattacher la traduction « rat » au verbe ni l'inverse. Vérifier si `ñiiñanbinne` est une variante, un synonyme ou une autre espèce. |
| `tibille / gundunñogome` | Girafe | SNK-LEX-4755 : gazelle | Les espèces ne sont pas interchangeables. Maintenir les deux identifications comme candidates séparées et vérifier les noms régionaux auprès du référent. |
| `faringije` | Cochon, porc | SNK-LEX-1991 : phacochère | Animaux apparentés mais distincts. Ne pas remplacer le sens « phacochère » par « porc » ni créer une équivalence synonymique sans preuve. |
| `gundunfare` | Zèbre | SNK-LEX-2492 : phacochère | Divergence zoologique importante ; garder deux entrées candidates séparées. Vérifier la segmentation et les éventuelles formes composées. |
| `boyi / boyinaajo / boyinaare` | Renard | SNK-LEX-0263 : source souterraine / `bayi` | Rapprochement incertain, possiblement formel. Conserver les formes et leurs graphies exactes ; ne pas assimiler `boyi` à `bayi` par proximité orthographique. |
| `ceero` | Perroquet | SNK-LEX-0272 : youyou, perruche sénégalaise ; scie | Le lexique contient des oiseaux proches et un autre sens nominal. Vérifier si « perroquet » est une catégorie générique, une espèce précise ou un emploi distinct ; conserver « scie » séparément. |
| `kundiine / kuuña` | Tortue | SNK-LEX-3260 : tortue de terre (O) / chat-tigre (E) | La source lexicale signale déjà des différences régionales. Ne pas uniformiser les variantes ; faire confirmer l'association de chaque forme à l'espèce et à la variété régionale. |

## Recouvrements à préserver

| Forme documentaire | Sens | Entrée rapprochée | Traitement |
|---|---|---|---|
| `boore` | Pigeon | SNK-LEX-0560 : tourterelle, pigeon | Recouvrement proche, mais « pigeon » et « tourterelle » peuvent désigner des espèces différentes. Garder la définition détaillée et documenter l'identification locale. |
| `bakkaane` | Lézard | SNK-LEX-1353 : margouillat, lézard | Glose générale compatible avec une identification plus précise. Ne pas effacer le terme « margouillat » ; vérifier si le document vise une catégorie plus large. |
| `fantanŋe` | Crapaud | SNK-LEX-1959 : grenouille, crapaud | La glose existante couvre les deux catégories. Vérifier si le document distingue le crapaud de la grenouille ou utilise le terme générique. |
| `jaame` | Guêpe | SNK-LEX-2630 : guêpe, frelon | Recouvrement fort ; préserver les deux noms d'insectes dans la définition, sans supposer qu'ils sont synonymes dans tous les contextes. |
| `fune` | Singe | SNK-LEX-2172 : singe / jumeau / semblable | Le sens animalier existe déjà, avec des sens supplémentaires. Ne pas confondre cette entrée avec `fina/fune/funè` du bloc des métiers, dont la glose documentaire est différente. |

## Décisions

1. Aucune entrée lexicale existante n'est modifiée.
2. Aucune espèce n'est inférée à partir d'une simple proximité avec une autre espèce.
3. Les variantes `ñiiñanbinne`, `boyinaajo`, `boyinaare`, `gundunñogome` et `kuuña` restent intactes.
4. Les sens non animaliers des entrées homographes restent conservés ; l'audit n'autorise aucune fusion.
5. Les nouvelles gloses documentaires demeurent candidates à vérifier auprès d'un référent, avec phrase d'exemple et contexte d'usage.

## Conclusion

Le bloc animalier révèle surtout des risques de confusion entre espèces voisines, entre nom et verbe, et entre formes régionales. Les cas `tibille/gundunñogome`, `faringije`, `gundunfare`, `gaja` et `boyi` doivent rester explicitement séparés jusqu'à validation. La prudence consiste à préserver les identifications concurrentes plutôt qu'à choisir arbitrairement une traduction.
