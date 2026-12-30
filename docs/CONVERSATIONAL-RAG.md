# Architecture conversationnelle — SoninkeGPT

## État vérifié de l'implémentation

Le dépôt utilise une interface statique (HTML/CSS/JavaScript) et un service FastAPI existant sous `voice_api/`. Le service Render `soninkegpt-voice-api` déploie la branche `main`; cette branche de travail n'est donc pas en production tant qu'elle n'est pas fusionnée et déployée.

Dans cette branche `feature/conversational-rag-foundation` :
- `POST /api/chat` est ajouté à `voice_api/main.py`.
- Les trois modes `translation_vocabulary`, `culture_history` et `general` sont validés par le schéma d'entrée.
- L'historique, le message et le contexte fourni par le corpus sont limités en taille.
- Les clés restent côté serveur.
- Des tests de contrat sont ajoutés dans `voice_api/tests/test_chat.py`.

**État actuel :** le frontend de cette branche appelle maintenant `/api/chat` pour les demandes explicatives, grammaticales et culturelles reconnues par des règles simples. Il construit un contexte borné à partir des entrées déjà chargées en mémoire, du livret d'expressions et des exemples locaux, en conservant le statut et la provenance lorsqu'ils existent. Les demandes ordinaires de traduction/vocabulaire restent sur le moteur local existant. Si l'API distante échoue, l'application revient au moteur local et l'indique. Le service Render public ne sert pas ce code tant que la branche n'est pas fusionnée puis déployée.

**Limites restantes :** la sélection du mode est heuristique, il n'y a pas encore de sélecteur de mode dans l'interface, et les références retournées par le backend ne sont pas encore affichées comme fiches de sources. Ce n'est pas un index sémantique complet : la récupération locale repose sur le recouvrement des mots de la demande avec les champs lexicaux chargés.

## Récupération lexicale — amélioration en cours (PR #79)

Les catégories grammaticales sont conservées comme métadonnées, mais exclues du score sémantique : une requête générique comme « nom » ne doit pas faire remonter tous les noms.

La PR #79 améliore le rappel du corpus local, sans constituer un moteur sémantique :
- correspondances exactes dans les deux sens (soninké ↔ français) ;
- prise en compte des variantes orthographiques déjà documentées, sans réécrire la graphie source affichée ;
- conservation des diacritiques dans la clé de recherche soninkée : si la requête porte explicitement une marque tonale, les formes portant d'autres tons ne sont pas fusionnées ;
- si la requête ne précise pas le ton, plusieurs formes compatibles peuvent être proposées comme candidates, sans arbitrage automatique ;
- prise en compte des formes soninkées courtes que le filtre conversationnel français écartait auparavant ;
- conservation des statuts et provenances des entrées ;
- une relation candidate du livret ne bloque pas la vérification d'un exemple indépendant confirmé : les deux relations conservent leur statut propre, et l'exemple confirmé peut établir l'attestation de la forme ;
- les recherches et attestations lexicales, les exemples et le livret d'expressions conservent les distinctions tonales lors d'une requête explicite ; les relations confirmées et candidates restent séparées, même lorsqu'elles partagent une forme soninkée ; une recherche sans ton peut retrouver plusieurs candidates sans les fusionner ;
- plusieurs sens français d'une même forme restent des relations distinctes, au lieu d'être concaténés dans une seule glose ; les recherches françaises exactes conservent également les formes tonales distinctes et signalent les correspondances à vérifier ;
- lorsqu'une expression française intégrée à une phrase possède plusieurs formes soninkées documentées, le mode de secours affiche les possibilités au lieu d'en choisir arbitrairement une et ne concatène jamais ces alternatives en une phrase soninkée artificielle ; le parcours de recherche de phrase conserve lui aussi les différentes correspondances du livret et les entrées lexicales exactes homonymes, au lieu de ne retenir que le premier résultat ; dans les réponses lexicales riches, une première forme affichée parmi plusieurs est explicitement marquée comme une possibilité, et une relation confirmée est préférée à une candidate pour l'entrée principale ;
- les réponses grammaticales qui retrouvent une phrase française exacte affichent toutes les relations exactes distinctes du corpus et du répertoire, au lieu de prendre la première ; les exemples non revalidés et les correspondances candidates restent signalés individuellement ;
- les exemples issus de sources non revalidées restent également signalés dans les résultats lexicaux courants, pas uniquement dans les recherches françaises exactes ou les réponses grammaticales ; ils conservent le même avertissement dans les résultats de phrases plus longues ; les entrées lexicales candidates ou externes gardent elles aussi leur étiquette « à vérifier » dans les réponses et les correspondances mot à mot ; le résultat lexical principal affiche ce statut lui aussi, pas uniquement les puces secondaires ; un exemple non revalidé ne suffit pas à lui seul à établir une attestation ; une relation d'exemple confirmée distincte peut toutefois confirmer la même forme sans effacer la candidate ; le même principe s'applique aux entrées lexicales : une candidate seule ne constitue pas une attestation, mais une entrée confirmée homonyme reste prioritaire ;
- une relation de traduction dont la note indique explicitement « source externe à confirmer » reste « À vérifier » et ce statut est affiché ; les exemples dont la source indique qu'ils ne sont pas revalidés indépendamment restent eux aussi signalés ; si la même forme possède par ailleurs une relation distincte confirmée, cette autre attestation n'est pas dégradée ni effacée.

Les accents d'une question française (par exemple « mangé ») ne sont pas interprétés comme des marques tonales soninkées lorsque le contexte est manifestement français. Une correspondance explicitement à confirmer est signalée comme telle dans les réponses et les assemblages indicatifs ; les notes internes de provenance ne sont pas exposées. Les tests de non-régression couvrent ce cas, les requêtes tonalisées et non tonalisées, les variantes et les formes courtes.

Cette amélioration reste sur une PR ouverte et non fusionnée : elle n'est pas encore déployée sur le service public. Elle ne corrige aucune expression et n'ajoute aucune donnée linguistique.

## Modes

1. **Traduction & Vocabulaire** — le contexte du corpus est prioritaire. Les formes non confirmées doivent rester signalées. Sans contexte, le service prévient que les formes ne sont pas validées.
2. **Culture & Histoire** — sépare les informations appuyées par le contexte des connaissances incertaines ; les références ne doivent jamais être inventées.
3. **Assistant général** — réponses générales, sans présenter une forme soninkée non vérifiée comme attestée.

## Contrat API actuellement ajouté

`POST /api/chat`

Exemple de requête :
```json
{
  "message": "Que signifie cette forme ?",
  "mode": "translation_vocabulary",
  "history": [{"role": "user", "content": "Question précédente"}],
  "corpus_context": "Entrée, traduction, provenance et statut issus du corpus local",
  "sources": [{"title": "Corpus local", "id": "identifiant-de-la-source"}]
}
```

Le frontend de cette branche remplit `corpus_context` depuis les résultats locaux calculés à partir des entrées, expressions et exemples réellement chargés. Le contexte est tronqué à une taille bornée. Les champs `sources` sont des métadonnées internes des résultats récupérés. Ils ne doivent jamais être rendus dans l'interface, inclus dans les réponses, ni révélés aux utilisateurs, même sur demande. Le backend peut les conserver pour l'audit interne ; la réponse publique ne contient ni références, ni URL, ni citations.

Réponse : `answer`, `mode`, `sources`, `corpus_context_used`, `degraded` et `warning`.

## Pipeline à terminer

1. Ajouter un sélecteur de mode accessible et explicite, si souhaité, en complément de la détection heuristique.
2. Améliorer la récupération locale au-delà du recouvrement lexical et mesurer la pertinence sur des questions de test.
3. Conserver les métadonnées de provenance uniquement en interne ; ne jamais afficher de sources, références, URL, citations ou bibliographies. Les statuts utiles peuvent être présentés sans révéler leur provenance.
4. Tester l'intégration frontend avec une API déployée, y compris le repli local lorsque le service est indisponible.
5. N'ajouter Supabase/pgvector ou une recherche externe qu'après configuration explicite, vérification des licences et tests de repli.
6. Tester les trois modes, les champs invalides, les erreurs du fournisseur et l'absence de clé API.
7. Vérifier l'expérience mobile, la confidentialité, les quotas et les contrôles d'accès avant l'ouverture publique.

## Configuration et sécurité

- Définir `OPENAI_API_KEY` côté serveur et, si nécessaire, `OPENAI_CHAT_MODEL`. Ne jamais exposer ces variables au navigateur.
- `OPENAI_TRANSCRIPTION_MODEL` reste utilisé pour la transcription vocale.
- Les requêtes sont bornées par `MAX_CHAT_MESSAGE_CHARS`, `MAX_CHAT_HISTORY_MESSAGES` et `MAX_CORPUS_CONTEXT_CHARS`.
- Le service ne doit pas journaliser le contenu des conversations ou des secrets.
- Avant la production, ajouter quotas/rate limiting et une protection contre les abus. L'endpoint actuel ne remplace pas ces contrôles.

## Validation

Commandes à exécuter depuis `voice_api/` :
```bash
pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
```

Ces tests vérifient le contrat HTTP et les appels simulés au fournisseur ; ils ne prouvent pas que la clé API, le réseau ou le fournisseur distant fonctionnent réellement. La branche doit passer les tests avant fusion et déploiement.

## Hors périmètre actuel

Aucune migration vers Next.js, aucun entraînement de modèle, aucun embedding ou index pgvector, aucune connexion Supabase et aucune recherche Web ne sont implémentés par ce changement. La priorité est d'intégrer le endpoint au frontend et de préserver l'intégrité du corpus soninké.


### Précision du rappel des expressions

Les notes du livret servent à expliquer la provenance et le statut des relations. Elles restent visibles dans le contexte transmis au modèle, mais ne participent pas au score de recherche : seul le sens français et les variantes linguistiques peuvent déclencher un résultat français.


### Classement des requêtes françaises multi-mots

Le rappel lexical ne se limite plus au nombre de mots partagés : lorsque plusieurs mots utiles d'une question apparaissent dans le même ordre et de façon contiguë dans un sens français du corpus, le résultat reçoit un bonus de cohérence de phrase. Les correspondances dont les mots sont dispersés dans un champ restent récupérables par recouvrement lexical, mais passent derrière une expression cohérente à couverture comparable. Cette règle ne modifie ni les graphies soninkées, ni les marques de ton, ni le statut de validation des relations. Un test synthétique vérifie le classement « professeur mathématiques » entre un sens contenant la séquence « professeur de mathématiques » et un sens où les deux mots sont éloignés.


Le champ `exemple_original` du lexique peut contenir des notes d'import ou de provenance (et pas nécessairement un exemple bilingue exploitable). Il est donc exclu du score sémantique, comme les notes du phrasebook. Les champs français de traduction et de définition restent recherchables ; les informations de provenance et de validation restent conservées dans le contexte et l'affichage des statuts.

### Préservation des variantes ambiguës

Une même graphie de variante peut être rattachée à plusieurs entrées du lexique. La recherche doit alors conserver chaque relation distincte, son sens français et son statut documentaire ; elle ne doit ni fusionner les entrées ni transformer une attestation externe ou une relation à concilier en validation certaine. Le banc de rappel couvre désormais deux collisions présentes dans le lexique réel : « gomme » (noxo / ventre et gonme / estomac, avec des statuts différents) et « bogu » (bugu / sortir et bukku / fermenter). Ces cas sont des tests de conservation des données, pas une affirmation que les variantes sont interchangeables dans tous les dialectes ou contextes.
### Ambiguïtés de traduction dans le repli multi-mots

Lorsqu'une expression française est analysée pour retrouver ses éléments lexicaux, une glose française identique peut correspondre à plusieurs formes soninkées distinctes. Le repli conserve alors toutes les entrées exactes candidates avec leurs statuts ; il ne choisit pas la première ligne du lexique. Si au moins deux formes soninkées concurrentes subsistent, aucune phrase unique n'est assemblée. Les correspondances restent consultables comme pistes lexicales, et les éléments sans correspondance restent signalés.

Ce garde-fou est testé sur « poisson », dont le lexique contient plusieurs formes distinctes. Il ne prétend pas que ces formes sont synonymes, dialectalement interchangeables ou substituables dans une phrase. Une phrase complète ne peut être présentée comme attestée que si elle existe dans une source de phrases, ou si une règle grammaticale est indépendamment validée.
