# Audit de l'identité audio et des variantes orthographiques — 19 décembre 2026

Révision analysée : `52ac548b438b978361d81799ab12d2fc55dce91d`

## Constat

Le générateur `scripts/generate_voice.py` et le lecteur `app.js` utilisent tous deux une normalisation qui remplace `ñ` par `ɲ`, puis retire les marques combinantes. Le résolveur audio applique en plus des équivalences phonético-orthographiques telles que `ñ/gn/ny/ɲ`.

Cette normalisation est utile pour retrouver des formes tolérées par l'interface, mais elle ne peut pas servir d'identité de stockage pour des variantes dont la prononciation peut être régionalement différente.

## Exemple concret

Le référent a confirmé que `xaña` et `xaɲa` ont le même sens (« chasser ») et doivent être conservés comme deux graphies. Avec la clé actuelle, les deux graphies sont ramenées à la même clé normalisée. À l'avenir, cela peut :
- fusionner deux formes distinctes pendant la construction de la mémoire audio ;
- empêcher de stocker deux enregistrements distincts ;
- faire jouer l'audio d'une graphie pour l'autre dans l'application.

Le même principe de prudence s'applique aux variantes régionales confirmées : `bundanne/bundanŋe`, `xarallenme/xarallenma`, `xaranne/xaranŋe`, `xarannaana/xaranŋaana`, `gacce/gace`, `gaga/gage`, `jigijappe/jigijapa`, `aaxi/waxi/waaxi`, `yaxi/yaxu/yexi`, `jonke/jonko` et `hadama/Haadama`. Certaines ne sont pas fusionnées par la normalisation actuelle ; elles sont listées ici pour rappeler que l'identité audio doit rester distincte de l'équivalence sémantique.

## État observé

- La mémoire audio contient 1 635 entrées au commit analysé.
- Aucun doublon de texte distinct n'a été détecté dans cette mémoire avec la clé actuelle.
- Cela ne prouve pas l'absence de risque : les formes régionales récemment confirmées ne sont pas toutes encore enregistrées dans la mémoire.
- Aucun WAV existant n'a été modifié et aucune nouvelle génération n'a été lancée.

## Correction technique recommandée avant génération massive

1. Introduire une clé d'identité audio stricte, Unicode NFC + casse/espaces normalisés, qui conserve `ñ`, `ɲ`, `ŋ`, les diacritiques et les graphies distinctes.
2. Garder la normalisation phonétique actuelle uniquement comme recherche de secours, jamais comme clé de stockage.
3. Dans `app.js`, faire passer la recherche exacte avant les alias ; si plusieurs formes distinctes partagent une clé phonétique, ne jamais choisir arbitrairement l'audio d'une autre forme.
4. Ajouter des tests de non-confusion pour `xaña/xaɲa` et pour les variantes régionales confirmées.
5. Conserver les audios historiques et leurs validations sans réécriture automatique.

## Décision de sécurité

Aucune modification de `generate_voice.py`, `app.js` ou de la mémoire audio n'est faite dans cet audit. La correction doit être implémentée avec tests ciblés avant de lancer une génération de masse. Les nouveaux enregistrements du référent restent la voie prioritaire.
