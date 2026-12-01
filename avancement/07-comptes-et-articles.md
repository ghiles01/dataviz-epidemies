# Étape 7 — Espace des comptes : connexion, tableau de bord et articles (01-02/12/2026)

**Fait (Youcef, lot 4)**
- **Connexion** (`pages/Connexion.tsx`, maquette 6) : écran coupé en deux, formulaire e-mail et mot de passe,
  messages selon la réponse de l'API (401, 422, serveur endormi ou indisponible). Contexte d'authentification
  (`auth/`) : jeton gardé dans le navigateur et vérifié au chargement, `<RouteProtegee>` pour les pages
  réservées, nom de l'utilisateur et « Déconnexion » dans l'en-tête.
- **Enregistrement des analyses** : bouton « Enregistrer comme analyse » sous chaque vue d'Explorer, une fois
  connecté (`analyses/EnregistrerAnalyse.tsx`). Registre des graphiques (`charts/registre.ts`) pour les quatre
  types (`calendrier`, `comparateur`, `nuage_croisement`, `virus_vaccin`) : il décrit une analyse en une ligne
  et la redessine en D3 (`analyses/GraphiqueAnalyse.tsx`).
- **Tableau de bord** (`pages/TableauDeBord.tsx`, maquette 5) : trois colonnes — mes analyses et mes articles
  avec leur statut (✎ Brouillon, ⏳ Soumis, ✓ Publié, × Refusé) ; rédaction (titre, chapeau, texte Markdown,
  graphique inséré, enregistrer le brouillon, soumettre) ; validation par un admin (publier, ou refuser avec
  un commentaire obligatoire). Deux colonnes sous 1 100 px, une sous 800 px. `#/redaction` y renvoie.
- **Articles publics** : page `#/articles` en cartes et page d'un article `#/articles/:id` (Markdown, graphique
  interactif à la place de la ligne `[graphique]`, rappel « Corrélation n'est pas causalité »). Le détail est
  chargé à la demande pour ne pas alourdir le reste du site.
- Correctifs : graphique « Virus et vaccin » lisible dans un cadre étroit (tableau de bord, article) ; les
  3 derniers articles en cartes sur l'Accueil, comme sur la page Articles ; les tests ne dépendent plus d'un
  fichier `frontend/.env` local.
- 38 tests vitest (dont le découpage du texte autour de `[graphique]`, le registre et les messages de connexion).
- Documentation : [guide du tableau de bord](../docs/guides/04_tableau-de-bord.md),
  [guide des articles](../docs/guides/05_articles.md), section « Un graphique dans un article » de
  [l'architecture](../docs/architecture.md).

**Décisions**
- La rédaction se fait dans le tableau de bord (maquette 5) plutôt que sur une page à part.
- Un seul graphique par article ; sans ligne `[graphique]`, il vient après le texte.
- Le HTML écrit dans un article n'est pas interprété (affiché comme du texte).
- Sans API (GitHub Pages), pas de compte ni d'article : la page Articles l'explique et renvoie vers Explorer.

**Reste à faire**
- Test complet sur l'API en ligne, avec un compte analyste et un compte admin.
- Rédiger les premiers articles de conclusion pour le jalon du 6 janvier.
