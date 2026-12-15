# Bamboche

Organisation de fêtes entre amis. Premier module : le vote Condorcet.

```sh
npm install
npm run dev     # développement
npm test        # tests du dépouillement
npm run build   # types + build dans dist/
```

## Structure

```
src/
  core/       Firebase, session (identité anonyme, droit admin)
  shared/     composants réutilisables entre modules
  styles/     tokens, base, boutons et formulaires
  features/   un dossier par module, avec ses propres routes
    vote/     condorcet.ts (calcul pur), poll.service.ts (Firebase), pages et composants
```

Ajouter un module : créer `features/<module>/` avec son `routes.ts`, puis l'ajouter dans `src/router.ts`.

## Firebase

`database.rules.json` est à coller dans Realtime Database > Règles à chaque modification.
Le code admin vit uniquement dans la base, sous la clé `adminCode`.

## Déploiement

Chaque push sur `main` publie le site (Settings > Pages > Source : **GitHub Actions**).
