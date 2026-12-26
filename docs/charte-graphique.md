# Charte graphique

L'emblème vient de la charte « Plateforme Épidémies » v1.0 ([charte-graphique.pdf](charte-graphique.pdf)) :
un virus stylisé en réseau (nœuds et liens : la surveillance et la connexion des données), entouré de 4 arcs
(le temps, la continuité). **Ses couleurs ont été adaptées à celles des visualisations du site**, pour que le
logo, l'interface et les graphiques forment un seul ensemble (variante « C » choisie le 29/11/2026).

## Couleurs

| Nom | Hex | Dans le logo | Dans le site et les graphiques |
|---|---|---|---|
| Bleu | `#2a78d6` → `#1c5cab` | arcs, nœuds | liens, A(H1N1), saison A du comparateur |
| Orange | `#eb6834` | nœuds | A(H3N2), saison B, pic d'une courbe |
| Vert d'eau | `#1baf7a` | nœuds | B |
| Bleu clair | `#9ec5f4` | liens du réseau | — |
| Encre | `#0b0b0b` | nœud central | texte principal |
| Gris | `#52514e` | — | texte secondaire, « en France » |

Les trois couleurs bleu, orange et vert d'eau sont toujours utilisées dans cet ordre ; elles ont été vérifiées
pour rester distinctes pour les daltoniens. Les échelles séquentielles (calendrier, carte) sont un dégradé de bleu
clair → foncé : `#cde2fb #9ec5f4 #6da7ec #3987e5 #256abf #184f95 #0d366b`. Les jetons sont dans
`frontend/src/index.css`.

Dans l'interface, les textes, liens et boutons bleus utilisent `#1f6bc5`, un cran plus foncé : le bleu `#2a78d6` n'a
qu'un contraste de 4,4:1 sur blanc, sous le seuil d'accessibilité AA (4,5:1). Il reste réservé aux graphiques.

## Logo

| Fichier (`frontend/public/`) | Usage |
|---|---|
| `logo.svg` | Logo complet, **64 px de haut minimum** (sinon le réseau devient illisible) |
| `logo-horizontal.svg` | Logo + nom, pour l'accueil, le README, les documents |
| `logo-blanc.svg`, `logo-horizontal-blanc.svg` | Versions blanches pour fond sombre |
| `logo-icone.svg` (= `favicon.svg`) | Version allégée (6 nœuds, traits épais) pour les petites tailles : en-tête du site, onglet |
| `logo-512.png`, `apple-touch-icon.png` | Icônes en image (partage, écran d'accueil mobile) |
| `docs/images/logo-social.png` | Image du README et aperçu de partage GitHub (1280 × 640) |

Règles reprises de la charte : garder les proportions ; laisser autour du logo au moins la hauteur d'un arc ;
ne pas déformer ni ajouter d'effets ; de préférence sur fond blanc ou très clair.

## Icônes

`frontend/public/icones/` : 6 icônes linéaires 24 × 24, trait de 2 px, aux couleurs du logo.

| Fichier | Sens | Usage prévu |
|---|---|---|
| `reseau.svg` | Réseau de surveillance | sources de données, accueil |
| `saisons.svg` | Saisons, le temps | calendrier, comparateur |
| `sante.svg` | Santé | épidémies, maladies |
| `tendance.svg` | Tendance | croisements, corrélations |
| `vaccin.svg` | Vaccination (bouclier) | vue vaccination |
| `regions.svg` | Régions (carte de France) | carte des régions |

Toujours accompagner une icône d'un texte ou d'un `aria-label` (accessibilité).

## Typographie

Inter (repli : Helvetica, Arial), sans-serif. Titres en gras (800 pour le logo). Contraste élevé partout.
