# Vérification anglaise des entrées lexicales

Le lexique actif est protégé par le contrôle `scripts/check_english_lexicon.py`.

## Règle de fusion

Toute entrée nouvelle ou toute modification de sa forme soninkée, de son sens français, de ses variantes ou de sa traduction anglaise doit avoir :

1. une valeur non vide dans la colonne `english` du lexique actif ;
2. une fiche correspondante dans `data/translation/english-review-status.json` ;
3. le statut `verified`, une personne réviseuse, une date et la méthode `human` ;
4. une fiche qui correspond exactement aux formes, au sens français, aux variantes et à la traduction présentes dans le CSV.

Une traduction générée automatiquement ou proposée par une IA peut servir de brouillon, mais ne peut pas être déclarée vérifiée sans contrôle humain bilingue. Tant que le sens est ambigu, conserver l'entrée en zone de candidature/quarantaine et utiliser `needs_review` : la CI bloque alors la fusion dans le lexique actif.

Exemple de fiche (remplacer les valeurs par celles de l'entrée réelle) :

```json
{
  "entries": {
    "SNK-LEX-0000": {
      "status": "verified",
      "soninke": "forme exacte",
      "french": "sens français confirmé",
      "variants": "",
      "english": "faithful English meaning",
      "reviewer": "identifiant du réviseur bilingue",
      "reviewed_at": "2026-12-25",
      "review_method": "human"
    }
  }
}
```

Le contrôle compare la branche à sa base Git : les anciennes entrées qui n'ont pas encore de traduction anglaise ne sont pas bloquées rétroactivement. En revanche, une nouvelle entrée, une variante ajoutée, un sens modifié ou une traduction modifiée doit être revérifié. Les suppressions du lexique actif sont bloquées par défaut.

## Limite importante

Ce mécanisme automatise la détection, la traçabilité et le blocage avant fusion. Il ne prétend pas produire seul une traduction sémantiquement fiable : l'outil de traduction automatique et sa validation bilingue doivent rester distincts. Aucune entrée ambiguë ne doit être traduite par supposition.
