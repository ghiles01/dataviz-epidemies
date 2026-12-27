# Tableau de bord (lot 4)

Maquette : [`docs/images/maquette-5-tableau-de-bord.png`](../images/maquette-5-tableau-de-bord.png).
Fichiers : `frontend/src/pages/TableauDeBord.tsx`, `frontend/src/pages/tableau-de-bord/PastilleStatut.tsx`,
`frontend/src/pages/tableau-de-bord/ValidationAdmin.tsx`, `frontend/src/analyses/GraphiqueAnalyse.tsx`,
`frontend/src/analyses/EnregistrerAnalyse.tsx`, `frontend/src/api/redaction.ts`.

## Accès

- Adresse `#/tableau-de-bord`, protégée par `<RouteProtegee>` : sans compte connecté, on est renvoyé vers
  `#/connexion` (voir [03_page-connexion.md](03_page-connexion.md)). L'ancienne adresse `#/redaction` renvoie ici.
- Le tableau de bord a toujours besoin de l'API : si `VITE_API_URL` est vide, la page affiche seulement
  « L'API n'est pas configurée : le tableau de bord en a besoin. »
- La page prend plus de largeur que les autres (classe `large` sur `<main>`).

## Mise en page

Trois colonnes :

- **à gauche**, deux cartes :
  - **Mes analyses** (lien « + Nouvelle » vers Explorer) : les graphiques enregistrés depuis Explorer, avec
    leur titre et leur description en une ligne (« Nuage · 13 régions · 65 ans et plus · 2024-25 ») ;
    un clic insère l'analyse dans l'article ouvert, × la supprime (après confirmation). Liste vide : « Aucune
    analyse. Dans Explorer, réglez un graphique puis « Enregistrer comme analyse ». » ;
  - **Articles** (bouton « + Nouveau ») : mes articles, chacun avec sa pastille de statut ;
    un clic l'ouvre au centre.

  | Statut (API) | Pastille |
  |---|---|
  | `brouillon` | ✎ Brouillon |
  | `soumis` | ⏳ Soumis |
  | `publie` | ✓ Publié |
  | `refuse` | × Refusé |
  | `cache` | ○ Caché (retiré du site, conservé ici) |

- **au centre**, la rédaction : titre « Rédiger un article » (ou « Modifier l'article », « Lire l'article »
  quand il n'est plus modifiable), puis :
  - champs **Titre**, **Chapeau** et **Texte (Markdown)**, avec un rappel : titres avec `##`, listes avec `-`,
    `**gras**`, et une ligne `[graphique]` pour placer le graphique ;
  - **Graphique inséré** : liste déroulante des analyses (ou « Aucun graphique ») et, en dessous, le graphique
    redessiné en D3 par `GraphiqueAnalyse` à partir du registre (`frontend/src/charts/registre.ts`) ;
  - boutons **Enregistrer le brouillon** et **Soumettre pour validation** (la soumission enregistre d'abord
    le texte), et **Supprimer** pour un article déjà enregistré (un article publié : admin seulement) ;
  - au-dessus du formulaire, la pastille de l'article ouvert ; s'il a été refusé, le commentaire de
    l'administrateur et « Modifiez l'article puis soumettez-le de nouveau. »
  - Pour un analyste, un article soumis, publié ou caché est en lecture seule. Un admin peut tout modifier.
  - **Aperçu** montre l'article comme sur le site (`articles/VueArticle.tsx`), sans rien enregistrer.
- **à droite** :
  - pour un **admin**, la carte **Validation (admin)** : chaque article soumis (« titre » — soumis par …),
    un champ « Commentaire pour l'auteur… », les boutons **✓ Publier** et **× Refuser** ; refuser demande un
    commentaire (bouton désactivé tant qu'il est vide). Un clic sur le titre ouvre l'article au centre ;
  - pour un **analyste**, un rappel du **circuit d'un article** avec les quatre pastilles.

## Gérer les articles (admin)

La liste de gauche montre **tous** les articles, avec leur auteur et un filtre (Tous, Publiés, Cachés, En préparation).

| Je veux… | Bouton |
|---|---|
| préparer un article | **+ Nouveau**, puis **Enregistrer le brouillon** |
| le mettre en ligne | **Publier** (sans passer par « Soumettre ») |
| corriger un article en ligne | l'ouvrir, puis **Enregistrer les modifications** : visible aussitôt |
| le retirer sans le perdre | **Cacher** (liste) ou **Cacher du site** ; **Publier de nouveau** le remet à sa date d'origine |
| l'effacer pour toujours | **Supprimer** |

## Petits écrans

| Largeur | Disposition |
|---|---|
| plus de 1 100 px | trois colonnes |
| 800 à 1 100 px | deux colonnes (listes, rédaction) ; la colonne de droite passe dessous, sur toute la largeur |
| moins de 800 px | une colonne ; la rédaction vient en premier |

## Routes de l'API utilisées

Toutes demandent le jeton de l'utilisateur connecté (`Authorization: Bearer …`).

| Appel | Rôle |
|---|---|
| `GET /api/analyses` | Mes analyses (toutes pour un admin), les plus récentes d'abord |
| `POST /api/analyses` | Enregistrer une analyse `{ titre, typeGraphique, config }` (bouton d'Explorer) |
| `DELETE /api/analyses/{id}` | Supprimer une analyse (403 si elle appartient à un autre compte) |
| `GET /api/redaction/articles` | Mes articles ; pour un admin, tous (`?statut=soumis` : ceux à valider) |
| `POST /api/redaction/articles` | Créer un article `{ titre, chapeau, texte, analyseId }`, en brouillon |
| `PATCH /api/redaction/articles/{id}` | Modifier un brouillon ou un article refusé (qui redevient brouillon) ; tous pour un admin |
| `DELETE /api/redaction/articles/{id}` | Supprimer (un article publié : admin seulement) |
| `POST /api/redaction/articles/{id}/soumettre` | brouillon → soumis |
| `POST /api/redaction/articles/{id}/publier` | brouillon, soumis, refusé ou caché → publié (admin) |
| `POST /api/redaction/articles/{id}/cacher` | publié → caché (admin) |
| `POST /api/redaction/articles/{id}/refuser` | soumis → refusé (admin), avec `{ "commentaire": "…" }` |

Une action qui ne correspond pas au statut de l'article répond **409** (« Impossible : l'article est … ») :
par exemple cacher un brouillon, ou modifier un article soumis sans être admin. Supprimer un article publié sans être admin
répond aussi 409. Une analyse qui n'est pas la sienne, insérée dans un article, répond 422. Le message de
l'API s'affiche sous les boutons.

## Tester

- En local :
  1. lancer la base et l'API : `docker compose up -d --build` (voir [01_installation.md](01_installation.md)) ;
  2. créer un compte admin : `docker compose exec backend python -m app.creer_admin` (demande l'e-mail, le nom
     et le mot de passe) ;
  3. dans `frontend/.env`, `VITE_API_URL=http://localhost:8000`, puis `npm run dev` ;
  4. se connecter, enregistrer une analyse depuis Explorer, rédiger un article, le soumettre puis le publier :
     il apparaît dans `#/articles`.
- En ligne : API https://dataviz-epidemies-api.onrender.com ; demander à Ghiles un compte analyste (ou admin)
  de test. Le serveur peut mettre jusqu'à une minute à se réveiller.
