# Audit des collisions « corps humain » et « santé » du document

Date : 2026-12-18  
Périmètre : comparaison des gloses du document « Mots soninké.docx » avec les entrées existantes recensées dans `data/reports/collisions-mots-document-2026-12-18.csv`.

## Statut et méthode

Cet audit est un contrôle documentaire de cohérence, pas une validation linguistique. Les deux colonnes de gloses sont conservées comme témoignages distincts. Aucune entrée du lexique, aucun statut d'attestation et aucun audio ne sont modifiés. Les correspondances proposées ci-dessous ne valent pas preuve d'identité sémantique ou dialectale.

## Corps humain

| Forme documentaire | Glose du document | Glose déjà présente | Décision prudente |
|---|---|---|---|
| `fate / hate` | corps | peau, chair, corps ; cueillir, séparer, divorce, sevrer | Le champ corporel et les emplois verbaux sont tous conservés. Ne pas réduire l'entrée à « corps » et ne pas fusionner automatiquement avec les verbes de séparation. |
| `yinte` | cheveu | cheveux | Correspondance singulier/pluriel plausible, mais la morphologie exacte n'est pas démontrée par cette seule ligne. Conserver les deux formulations. |
| `xanne` | cou ; voix, langage | cou | « cou » concorde ; « voix, langage » est une extension documentaire à vérifier, pas une traduction déductible de la première. |
| `kitte / kitti` | main, bras | main | Ne pas supprimer « bras » ; vérifier la variation de forme et la portée anatomique auprès d'un référent. |
| `doronme` | doigt | doigt, orteil ; panaris | La glose existante comprend des sens anatomiques et une affection. Le document ne tranche pas si « doigt » couvre aussi l'orteil ; garder la distinction en attente. |
| `konbo` | sein | sein, mamelle, tétine, grappe | « sein » concorde ; « grappe » peut être une polysémie distincte. Ne pas l'effacer. |
| `kuuse` | estomac | panse, estomac des ruminants | Le document peut viser l'anatomie humaine tandis que l'entrée existante précise la panse animale. Ne pas les déclarer équivalentes sans contexte. |
| `xoodo / falle` | dos | bas du dos, partie lombaire, taille ; mal au dos/reins ; bâti de la charrue | « dos » est trop général pour absorber les précisions anatomiques et l'emploi technique. Garder les variantes et les sens séparés. |
| `ta / taanu` | jambe, pied | pied, jambe | Recouvrement lexical manifeste, mais la distribution entre les deux formes et les deux parties du corps reste à documenter. |

## Santé et maladies

| Forme documentaire | Glose du document | Glose déjà présente | Décision prudente |
|---|---|---|---|
| `meseene / messeenee` | rougeole ; lèpre (sens concurrent à vérifier) | rougeole, varicelle | La rougeole concorde, mais la lèpre et la varicelle sont des maladies distinctes. Ne jamais les fusionner sous une étiquette générique ; marquer les sens concurrents à arbitrer. |
| `fiite / hiite / fite` | teigne ; gale ; herpès circiné (gloses à vérifier) | teigne | Seule la teigne concorde explicitement. Gale et herpès circiné restent des identifications incertaines, sans extension automatique de la définition. |
| `tolope / dolope` | molluscum contagiosum | maladie infantile contagieuse causant des boutons purulents | Le nom médical précis et la description populaire ne sont pas nécessairement synonymes. Conserver les deux formulations et demander confirmation clinique/linguistique, sans diagnostic. |
| `joogiye` | blessure (pl. joogiyu) | blessure | Correspondance directe sur la glose ; la forme plurielle documentaire est une information morphologique à conserver, non à généraliser à d'autres entrées. |
| `fi` | problème, ennui (pl. fiinu) | chose abstraite, affaire, événement, fait | Champ sémantique large et abstrait : le document sélectionne « problème/ennui », tandis que l'entrée existante est plus neutre. Ne pas remplacer l'une par l'autre ; conserver la pluralisation documentaire en attente de vérification. |

## Points de contrôle à demander au référent

1. Confirmer les oppositions anatomiques singulier/pluriel et la répartition des variantes `kitte/kitti`, `ta/taanu`, `fate/hate`.
2. Donner des phrases d'exemple distinctes pour les sens de `xanne`, `konbo`, `kuuse` et `xoodo/falle`.
3. Arbitrer séparément les noms de maladies `meseene/messeenee`, `fiite/hiite/fite` et `tolope/dolope`, idéalement avec une description locale et non une simple équivalence médicale française.

## Conclusion

Aucune collision de ce périmètre ne justifie une fusion automatique. Les recouvrements explicites (« corps », « cou », « doigt », « blessure ») sont utiles pour l'indexation, mais les sens supplémentaires, les variantes et les différences de niveau de précision doivent rester intacts. Aucun statut `atteste_source` n'est attribué par cet audit.
