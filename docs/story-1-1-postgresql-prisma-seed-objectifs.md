# Story 1.1 — PostgreSQL, Prisma et seed des objectifs

## Schéma et identités de seed

Prisma gère les modèles `Space`, `Quest` et `Step`. Une `Quest` appartient à un
`Space`; une `Step` appartient à une `Quest` et peut avoir une autre `Step`
comme parent. La migration initiale est dans `prisma/migrations/`.

Les identités utilisées par le seed sont protégées dans PostgreSQL :

- `Space.name` est unique ;
- `(Quest.spaceId, Quest.title)` est unique ;
- `(Step.questId, Step.parentStepId, Step.title)` est unique.

PostgreSQL considère normalement deux `NULL` différents dans un index unique.
Les Steps racines ont `parentStepId = NULL`, donc la migration
`20260722001000_add_seed_identity_constraints` crée l’index Step avec
`NULLS NOT DISTINCT`. Ainsi, deux Steps racines de même titre dans la même
Quest sont aussi refusées par la base.

Le seed utilise les `upsert` Prisma pour Space, Quest et les Steps enfants.
Prisma ne permet pas de fournir `null` dans le sélecteur unique composé d’un
`upsert`, donc les Steps racines sont recherchées/créées sous un verrou
transactionnel PostgreSQL (`pg_advisory_xact_lock`). Le verrou sérialise les
exécutions du seed, et l’index `NULLS NOT DISTINCT` reste la protection de la
base contre les doublons.

## Environnement et commandes

`DATABASE_URL` doit viser la base PostgreSQL à initialiser. Avec Compose, elle
est fournie au service `api`; les identifiants locaux sont définis dans `.env`.

```bash
npx prisma migrate deploy
npm run db:seed
npx prisma studio
```

Le seed est transactionnel, idempotent et sûr face à deux lancements
concurrents : il retrouve les ressources seedées par leur identité parentale,
crée les entrées absentes et ne supprime aucun enregistrement créé par
l’utilisateur.

Pour repartir d’une base locale vide, la commande suivante supprime le volume
PostgreSQL local puis relance migration et seed :

```bash
docker compose down -v
docker compose up --build -d
```

## Arbre obtenu

```text
Revenus
└── Gagner beaucoup d’argent (active)
    ├── Développer mon activité freelance (active)
    │   ├── Clarifier mes offres (locked)
    │   ├── Signer 3 clients récurrents (locked)
    │   └── Atteindre 5 000 € / mois (locked)
    ├── Lancer Cloudbreak (locked)
    │   ├── Lancer l’application (locked)
    │   ├── Obtenir mes premiers utilisateurs (locked)
    │   ├── Obtenir mes premiers utilisateurs premium (locked)
    │   ├── Atteindre 1 000 € MRR (locked)
    │   └── Scale Cloudbreak (locked)
    └── Démarrer l’achat-revente de voitures (locked)
        ├── Acheter un lecteur OBD (active)
        ├── Acheter le matériel de carrosserie (active)
        ├── Épargner 3 000 € pour le premier achat (locked)
        ├── Acheter le premier véhicule (locked)
        └── Réaliser la première revente (locked)
```
