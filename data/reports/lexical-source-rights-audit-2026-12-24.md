# Audit interne des ressources lexicales soninké — 24 décembre 2026

## Objet
Évaluer les ressources repérées pour alimenter la recherche lexicale de SoninkeGPT, application commerciale dont l'interface publique ne doit pas afficher de références ou de bibliographie. Cet audit est un filtre de décision, pas une autorisation juridique définitive. Aucune donnée lexicale n'est importée par ce document.

## Décisions

| Ressource | Licence / droits constatés | Portée et limites | Décision |
|---|---|---|---|
| snk_engine — données, corpus et documentation | CC BY 4.0 ; la page de crédits indique explicitement que l'usage commercial est permis sous condition de citer l'auteur. | Données décrivant la variété d'un locuteur de référence ; ne prétend pas couvrir toutes les variétés. | Ne pas copier dans SoninkeGPT tant que l'obligation d'attribution n'est pas résolue de manière compatible avec les exigences du produit, ou qu'une licence alternative écrite n'est pas obtenue. Utilisable comme piste de recherche non copiée. |
| MWiML / Open-Data-Mauritania | Le dépôt indique CC BY 4.0 par défaut pour les jeux produits par MWiML, sauf mention contraire ; les jeux externes conservent leurs licences propres. | Il faut contrôler la carte de données, la provenance et la licence de chaque sous-ensemble, pas appliquer le badge global à tous les fichiers. | Quarantaine jusqu'à vérification fichier par fichier et des droits sur les sources tierces. |
| Ilo-v1 / MauriCorpus | CC BY-NC-SA 4.0 ; la fiche précise que l'usage commercial nécessite de contacter les auteurs et que certains textes sources tiers restent sous leurs conditions initiales. | Le corpus parallèle inclut du soninké, mais les droits sont incompatibles avec l'usage commercial sans autorisation expresse. | Exclu de la production commerciale en l'état. Demander une autorisation commerciale écrite si ce corpus est jugé indispensable. |
| Asawan — Lexique Soninké-Français-Anglais | Lexique téléchargeable annoncé ; aucune licence de réutilisation commerciale n'a été identifiée sur la page consultée. | L'accès gratuit au téléchargement ne vaut pas licence. Le fichier complet n'a pas été analysé ni autorisé. | Ne pas extraire ni intégrer en production avant autorisation écrite/licence explicite. |
| ASJP — Wordlist Soninke | La base ASJP est CC BY 4.0 ; la page de la liste soninké indique comme source une ancienne adresse du lexique Asawan. | La licence de la base ASJP ne prouve pas à elle seule les droits sur les données sous-jacentes reprises d'Asawan. Liste courte (46 concepts affichés), pas un dictionnaire complet. | Ne pas réutiliser les entrées soninké en production tant que les droits sur la source sous-jacente ne sont pas clarifiés. |
| Glottolog / WALS | CC BY 4.0 pour les ressources typologiques/catalogues. | Métadonnées de langue et typologie ; ne constituent pas une source de définitions lexicales à importer. | Utilisation documentaire limitée, sans import lexical. |
| Publications linguistiques sous CC BY-NC-SA ou droits réservés | Selon chaque publication ; plusieurs sources lexicales étudiées précédemment interdisent l'usage commercial ou ne donnent pas d'autorisation de réutilisation. | Une validation personnelle d'un sens ne transfère pas les droits sur une compilation, une définition ou une transcription tierce. | Exclues de la production commerciale en l'état. |

## Règles d'admission
1. Examiner la licence du fichier précis, pas seulement celle du site, du dépôt ou de la plateforme.
2. Examiner séparément les droits sur les éléments tiers, la compilation et la base de données.
3. Enregistrer en interne le titulaire, l'URL, la version/date, la licence, les obligations d'attribution, les modifications et l'autorisation écrite éventuelle.
4. Si l'attribution obligatoire ne peut pas être satisfaite sans enfreindre les exigences de publication du produit, ne pas intégrer la ressource sans accord alternatif écrit.
5. Les contenus NC, les droits inconnus et les contenus tiers non clarifiés restent exclus de la production commerciale.
6. Les réponses originales de locuteurs nécessitent un consentement et une autorisation couvrant expressément les usages prévus ; consentement à l'enquête et licence commerciale sont deux éléments distincts.

## Sources consultées
- snk_engine, crédits et licences : https://oscarmedra.github.io/snk_engine/credits/
- MWiML, dépôt Open-Data-Mauritania : https://github.com/mwimlmauritania-byte/Open-Data-Mauritania
- Fiche Ilo-v1, licence et réserves sur les sources tierces : https://huggingface.co/datasets/mwiml/Ilo-v1
- Asawan, lexique soninké-français-anglais : https://www.asawan.org/fr/lexique_soninke
- ASJP, Wordlist Soninke et source Asawan : https://asjp.clld.org/languages/SONINKE
- Glottolog, licence CC BY 4.0 : https://glottolog.org/glottolog?iso=snk
- WALS, langue Soninke et licence CC BY 4.0 : https://wals.info/languoid/lect/wals_code_snn

## État
- Aucune entrée lexicale importée à la suite de cet audit.
- Aucun droit commercial présumé à partir d'un accès public ou gratuit.
- Aucune source NC ou à droits inconnus admise en production.
- Audit à réviser dès réception d'une licence alternative ou d'une autorisation écrite vérifiable.
