# Page Connexion (lot 4)

Maquette : [`docs/images/maquette-6-connexion.png`](../images/maquette-6-connexion.png).
Fichiers : `frontend/src/pages/Connexion.tsx`, `frontend/src/auth/AuthContext.tsx`.

## Mise en page

- Écran coupé en deux (50 / 50) :
  - **à gauche**, un panneau en dégradé bleu nuit → vert d'eau de la charte
    (`linear-gradient(155deg, #0d366b 0%, #184f95 40%, #1a7f9a 72%, #1baf7a 100%)`), texte blanc :
    logo blanc (`logo-blanc.svg`) + « 40 ans d'épidémies en France » ; accroche « Comprendre ce qui rend un
    hiver d'épidémie plus ou moins fort. » ; une phrase sur les sources ; 3 points (pastilles bleu clair,
    orange, vert d'eau) : croiser incidence, vaccination et virus · enregistrer ses analyses · publier des
    articles validés par un admin ; en bas, « Projet Visualisation interactive de données — M2 Data Science,
    Lyon 1 » ;
  - **à droite**, sur fond blanc, le formulaire centré (≈ 360 px) : titre « Espace analystes », sous-titre
    « Connectez-vous pour accéder au tableau de bord. », champs **E-mail** et **Mot de passe** (fond
    `#eef4fc`, bord `#cde2fb`), bouton **Se connecter** (même dégradé, en plus court : `#184f95` → `#1a7f9a`),
    « Les comptes sont créés par un administrateur. », lien « ← Revenir aux visualisations publiques ».
- Sans l'en-tête du site sur cette page (plein écran), police Inter.
- Écran de moins de 800 px : le panneau de gauche disparaît, seul le formulaire reste.

## Fonctionnement

- Appel : `POST /api/auth/connexion` avec `{"email": "...", "motDePasse": "..."}` →
  `{"jeton": "...", "utilisateur": {"id", "email", "nom", "role": "analyste" | "admin"}}`.
- `AuthContext` : `{ utilisateur, jeton, connexion(email, motDePasse), deconnexion() }` ; jeton gardé dans
  `localStorage` (dans un `try/catch`) et vérifié au chargement avec `GET /api/auth/moi` (s'il répond 401 :
  déconnexion). `<RouteProtegee>` renvoie vers `#/connexion` si personne n'est connecté.
- Après connexion : redirection vers `#/tableau-de-bord` ; dans l'en-tête, « Connexion » est remplacé par
  le nom de l'utilisateur + « Déconnexion ».
- Pas d'inscription : un admin crée les comptes (`POST /api/auth/utilisateurs`).

## Messages (sous le bouton)

| Cas | Message |
|---|---|
| En attente | « Connexion… le serveur peut mettre jusqu'à une minute à se réveiller. » (bouton désactivé) |
| 401 | « Email ou mot de passe incorrect. » |
| 422 | « Adresse email invalide. » |
| Pas de réponse / 5xx | « Serveur indisponible, réessayez dans un instant. » |
| `VITE_API_URL` vide (développement sans API) | « L'API n'est pas configurée. » |

## Tester

- En ligne : API https://dataviz-epidemies-api.onrender.com (documentation : `/docs`).
- Compte : demander à Ghiles un compte analyste (ou admin) de test.
