# Story 1.1 — PostgreSQL, Prisma et seed des objectifs

## Schéma

Prisma gère les modèles `Space`, `Quest` et `Step`. Une `Quest` appartient à un
`Space`; une `Step` appartient à une `Quest` et peut avoir une autre `Step`
comme parent. La migration initiale est dans `prisma/migrations/`.

## Environnement et commandes

`DATABASE_URL` doit viser la base PostgreSQL à initialiser. Avec Compose, elle
est fournie au service `api`; les identifiants locaux sont définis dans `.env`.

```bash
npx prisma migrate deploy
npm run db:seed
npx prisma studio
```

Le seed est transactionnel et idempotent : il retrouve les ressources seedées
par leur titre dans leur parent, crée les entrées absentes et ne supprime aucun
enregistrement créé par l’utilisateur.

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
