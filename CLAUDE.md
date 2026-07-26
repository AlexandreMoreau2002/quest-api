# CLAUDE.md — Quest API

Lire `../CLAUDE.md` et `../rules/quality.md` avant de travailler.

## Stack et commandes attendues

- NestJS, Prisma et PostgreSQL local via Docker Compose.
- `npm run start:dev` lance l’API.
- `npm run test`, `npm run lint`, `npm run build` doivent passer avant une PR.
- Les migrations Prisma et le seed sont documentés dans `README.md` et exécutables sans action manuelle ambiguë.

## Règles API

- Un module NestJS par domaine : `spaces`, `nodes`, `edges`.
- Controllers fins ; services responsables de la logique ; DTOs pour validation ; Prisma uniquement pour la persistence.
- Une suppression de Node ne supprime que ses Edges (`onDelete: Cascade` côté `Edge`, jamais côté `Node`) : les nœuds voisins restent dans le graphe, non reconnectés, à reconnecter manuellement depuis l'UI.
- Toute création d'Edge doit être rejetée si elle fermerait un cycle (le calcul de progression suppose un DAG).
- Chaque story API crée `docs/story-<id>-<slug>.md` et sa recette manuelle racine.
