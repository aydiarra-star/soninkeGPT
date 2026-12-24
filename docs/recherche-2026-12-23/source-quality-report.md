# Qualité des sources

## Sources reprises

| Source | Points forts | Limites | Confiance |
|---|---|---|---|
| Livres Bloom | Graphie standard du Mali, relecteur nommé, français souvent aligné | Certaines pages françaises ne traduisent pas le soninké ; 21 mots du lot A2 n'ont pas de traduction ; coquilles d'origine ; beaucoup de récits sont des adaptations | Moyenne |
| OpenSNK | Locuteur, parler indiqué (Gadiaga), phrases du quotidien | Mots parfois découpés de façon inhabituelle | Moyenne |
| snk_engine | Locuteur, textes suivis et dialogue | Graphie personnelle ; quelques phrases incomplètes ou mal alignées, signalées une par une | Moyenne |
| baf2 (Hantgan 2022) | Tons notés, liste récente | Parler non précisé ; formes en ⁿ, en ɔ et une dizaine d'autres écartées comme bruit | Moyenne |
| Koelle 1854 | Parler connu (Gadiaga), sens clairs | Notation ancienne ; français établi ici d'après la glose anglaise | Moyenne s'il est recoupé |
| Faidherbe 1887 | Source libre la plus riche : 1 448 mots, 342 phrases | Relevé d'après une reconnaissance automatique, **jamais contrôlé contre les images**. Longueur des voyelles et consonnes doubles non notées. Contexte colonial et militaire | Basse |
| Daniel 1910 | Mots de la vie quotidienne, dix légendes, conteurs nommés | Même limite de lecture ; jugements coloniaux dans l'article ; légendes en français seulement | Basse |
| Monteil 1905 | Neuf « contes soninké », un conteur nommé | Français seulement ; propos datés sur les femmes et l'esclavage | Moyenne |

## Le corpus de 1 306 paires

Le corpus `Mayoiga/Soninke-dataset` existe bien : environ 1 310 lignes, quatre types de textes et quatorze sources indiquées. Je n'ai pas recompté la répartition annoncée (861 contes, 163 devinettes, 162 phrases, 120 magazine).

Il **n'est pas exploitable** : il compile des ouvrages publiés, par exemple un livre de contes hébergé sur Calaméo, et rien ne montre que leurs auteurs ont donné leur accord. Aucune paire n'a été reprise.

## Comment lire la confiance

- **Haute** : même forme et même sens dans au moins deux sources indépendantes.
- **Moyenne** : source récente avec locuteur ou relecteur, ou récit publié et identifié.
- **Basse** : source ancienne isolée, ou mot sans traduction.

La confiance ne vaut jamais validation. Les 699 entrées restent à valider.
