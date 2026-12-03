# Articles publiés (lot 4)

Fichiers : `frontend/src/pages/Articles.tsx`, `frontend/src/pages/ArticleDetail.tsx`,
`frontend/src/articles/decouperTexte.ts`, `frontend/src/analyses/GraphiqueAnalyse.tsx`.

## Pages

| Adresse | Contenu |
|---|---|
| `#/articles` | Les articles publiés, du plus récent au plus ancien, en cartes : titre, chapeau, auteur, date de publication et description du graphique |
| `#/articles/:id` | Un article : titre, chapeau, auteur et date, texte mis en forme, graphique interactif, puis le rappel « Corrélation n'est pas causalité » |

Appels (publics, sans compte) : `GET /api/articles` et `GET /api/articles/{id}` (404 si l'article n'existe
pas ou n'est pas publié : « Cet article n'existe pas ou n'est pas publié. »).

## Texte et graphique

- Le texte est en Markdown, mis en forme par `react-markdown` : titres, listes, gras, liens. Le HTML écrit
  dans le texte n'est pas interprété, il s'affiche tel quel, comme du texte.
- Un article a un **graphique principal** (choisi sous le texte) et peut en **insérer d'autres** : une ligne
  `[graphique]` (ou `[graphique: un nom]`) place le graphique principal, une ligne `[graphique:12]` place
  l'analyse n° 12. Dans le tableau de bord, le bouton « + texte » à côté d'une analyse insère cette ligne au
  curseur. L'API n'accepte que les analyses de l'auteur (sinon 422) et renvoie la liste `analyses`
  (principal puis insérés, dans l'ordre du texte) avec chaque article (`backend/app/services/articles.py`).
- **Écran large (≥ 1000 px)** : le texte à gauche, les graphiques à droite dans un panneau qui reste visible,
  un onglet par graphique. Chaque ligne `[graphique…]` devient un renvoi numéroté : le cliquer, ou l'atteindre
  en lisant, affiche le graphique correspondant. **Écran étroit** : une colonne, chaque graphique à sa place
  dans le texte ; ceux qui ne sont placés nulle part viennent après le texte.
- Les graphiques sont redessinés en D3 à partir des analyses, grâce au registre
  (`frontend/src/charts/registre.ts`) : ce sont les mêmes graphiques interactifs que dans Explorer.
- Découpage du texte, thème et temps de lecture : `frontend/src/articles/segments.ts`.

## Page Articles

- L'article le plus récent est **à la une**, avec un aperçu de son graphique principal ; les autres suivent
  en cartes, avec l'icône et le nom de leur thème.
- Le **thème** est déduit du graphique principal : la maladie pour un calendrier ou un comparateur,
  « Vaccination » pour un nuage, « Virus et vaccin » pour la vue virus. Les onglets ne montrent que les
  thèmes qui ont au moins un article.
- La **recherche** porte sur le titre, le chapeau et le texte, sans tenir compte des accents ni des
  majuscules.

## Chargement à la demande

Le détail d'un article embarque le moteur Markdown : la page est chargée seulement à l'ouverture d'un
article (`lazy` dans `frontend/src/App.tsx`), avec « Chargement de l'article… » en attendant. La liste et
le reste du site n'en ont pas besoin.

## Sans API

Sur GitHub Pages sans backend (`VITE_API_URL` vide), il n'y a pas d'articles : la liste est vide avec le
message « Les articles sont servis par l'API, qui n'est pas configurée ici. » et un lien vers Explorer.
Avec l'API mais sans article publié : « Aucun article publié pour l'instant. »

## Sur l'Accueil

La section « Ce que montrent les données » de l'Accueil reprend les **3 derniers articles** publiés, avec les
mêmes cartes que la page Articles, et un lien « Tous les articles → ». Sans article, elle annonce que les
conclusions apparaîtront ici et renvoie vers Explorer.
