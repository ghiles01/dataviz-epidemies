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
- La première ligne `[graphique]` (ou `[graphique: …]`) marque la place du graphique ; sans elle, il vient
  après le texte. Les lignes `[graphique]` suivantes sont retirées (un seul graphique par article).
- Le graphique est redessiné en D3 à partir de l'analyse liée, grâce au registre
  (`frontend/src/charts/registre.ts`) : c'est le même graphique interactif que dans Explorer, avec sa légende
  « titre · description. Graphique interactif : survolez-le pour lire les valeurs. »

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
