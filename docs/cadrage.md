# Document de cadrage — 40 ans d'épidémies en France

**Groupe 8** · Ghiles HACID, Youcef HOUACHE
UE Visualisation interactive de données · Université Lyon 1 · M2 · 2026–2027
Dépôt : https://github.com/ghiles01/dataviz-epidemies · Site : https://ghiles01.github.io/dataviz-epidemies/

---

## 1. Problème abordé et besoin

Chaque hiver, la France connaît des épidémies de grippe, de gastro-entérite et de varicelle, mais leur force varie énormément d'une année à l'autre. Pour la grippe, le pic hebdomadaire mesuré par le réseau Sentinelles est monté à 827 cas pour 100 000 habitants en 2014-15, contre 314 en 2019-20, et seulement 59 en 2020-21. Les données pour comprendre ces écarts existent, mais elles sont dispersées entre trois producteurs (réseau Sentinelles pour les malades, Santé publique France pour la vaccination, OMS pour les virus en circulation et la composition des vaccins) et ne sont jamais montrées ensemble. Notre projet répond à la question : **qu'est-ce qui rend un hiver d'épidémie plus ou moins fort en France ?** Il met en relation, saison par saison et région par région, l'intensité des épidémies avec trois facteurs : la couverture vaccinale, le sous-type de virus dominant et l'adéquation entre le vaccin et le virus. Les conclusions tirées de ces croisements sont publiées sous forme d'articles.

## 2. Public cible et tâches

**Public principal : le grand public curieux et les journalistes santé.** Ils entendent chaque hiver que « la grippe est forte cette année » sans pouvoir le vérifier ni comprendre pourquoi. Ils utilisent l'espace public : visualisations interactives et articles.

**Public secondaire : les analystes** (membres de l'équipe, étudiants en santé publique). Depuis un tableau de bord réservé, ils explorent les croisements, enregistrent des analyses et rédigent des articles, qu'un administrateur valide avant publication.

### Les 3 tâches principales

| # | Tâche | Données | Pourquoi cette tâche |
|---|---|---|---|
| T1 | **Classer les hivers grippaux depuis 1984 selon leur intensité** (pic, semaine du pic, cumul) et situer l'hiver en cours par rapport à eux | Sentinelles, France et 13 régions | C'est la question que se pose le public chaque hiver. Elle fixe la mesure d'intensité utilisée par les deux autres tâches. |
| T2 | **Identifier les régions où une couverture vaccinale plus faible chez les 65 ans et plus va avec un hiver grippal plus fort** (2016-17 → 2025-26) | Sentinelles régions + couverture vaccinale par région | La vaccination est le levier d'action principal. Le niveau régional donne 130 couples région × saison au lieu d'une dizaine au niveau national. |
| T3 | **Déterminer si les hivers dominés par la grippe H3N2, ou ceux où le vaccin correspondait mal au virus, sont plus forts que les autres** (2008-09 → 2025-26) | Sentinelles + FluNet + composition des vaccins + efficacité vaccinale | Elle relie l'intensité aux « mutations » du virus, le facteur le moins connu du public. |

La gastro-entérite et la varicelle servent de **points de comparaison** dans T1 : elles ne dépendent ni du vaccin grippal ni des sous-types FluNet, et montrent si un hiver « fort » l'est pour toutes les maladies ou seulement pour la grippe.

## 3. Sources de données

Tous les fichiers ont été téléchargés et vérifiés le 27/11/2026. Le détail des contrôles est dans [docs/donnees.md](https://github.com/ghiles01/dataviz-epidemies/blob/main/docs/donnees.md).

| Source | Contenu | Période | Niveau | Accès |
|---|---|---|---|---|
| **Réseau Sentinelles** (Inserm, Sorbonne Université) | Incidence hebdomadaire estimée : grippe (indicateur 3), diarrhée aiguë (6), varicelle (7) | Grippe 1984 → 2026, autres 1990 → 2026 | France métropolitaine + 13 régions | CSV `sentiweb.fr/datasets/incidence-{PAY,RDD}-{3,6,7}.csv` |
| **Santé publique France — Odissé** | Couverture vaccinale grippe des moins de 65 ans à risque et des 65 ans et plus | 2016-17 → 2025-26 | Régions et départements | CSV (export API Odissé) |
| **Santé publique France — page web** | Couverture vaccinale grippe nationale par groupe d'âge | 2008-09 → 2024-25 | France | Tableaux HTML, saisis dans `pipeline/donnees_manuelles/` |
| **OMS — FluNet** | Virus grippaux détectés par semaine et par sous-type (H1N1pdm09, H3N2, B/Victoria, B/Yamagata) | 1997 → 2026 | France | CSV (API publique `xmart-api-public.who.int/FLUMART/VIW_FNT`) |
| **OMS — composition des vaccins** | Souches recommandées pour l'hémisphère Nord | 2008-09 → 2026-27 | — | Saisie manuelle |
| **CDC — US Flu VE Network** | Efficacité vaccinale globale par saison, avec intervalle de confiance | 2008-09 → 2025-26 | États-Unis (proxy) | Saisie manuelle |

### Intérêt et limites

| Source | Intérêt principal | Limites |
|---|---|---|
| Sentinelles | 40 ans de données hebdomadaires sans trou au niveau national ; mêmes codes de région que la vaccination | Ce sont des **estimations** (avec intervalle de confiance), pas des comptages. **Depuis la semaine 2020-12, la grippe est estimée à partir d'une partie du nouvel indicateur IRA** : comparaison avec l'historique à faire avec prudence. Régions incomplètes avant mi-2007 (surtout la Corse). Les niveaux des années 1980-90 (pic de 1 793 en 1988-89) reflètent aussi l'évolution du réseau et des définitions. |
| Vaccination par région | 13 régions × 10 saisons : assez de points pour un vrai croisement | Ne commence qu'en 2016-17. Contient les DOM, absents de Sentinelles. Ne couvre que les publics ciblés par la vaccination, alors que l'incidence concerne tous les âges. |
| Vaccination nationale | Remonte à 2008-09 | **Deux méthodes successives** (CnamTS régime général jusqu'en 2015-16, puis SNDS tous régimes) que Santé publique France juge « pas complètement comparables ». |
| FluNet | Seule source publique sur le sous-type de virus par semaine | Une partie seulement des virus est sous-typée (14 à 44 % selon les hivers depuis 2010-11, 94 % pendant la pandémie de 2009-10), trop peu avant 2008-09. Deux lignes par semaine (sources sentinelle et non sentinelle) à additionner. Licence CC BY-NC-SA 3.0 IGO : citation obligatoire, usage non commercial. |
| Composition des vaccins | Permet de repérer les années où la souche H3N2 du vaccin change, signe que le virus a évolué | Ne dit pas directement si le vaccin « collait » au virus de l'hiver. |
| Efficacité vaccinale | Une seule source : 17 saisons estimées entre 2008-09 et 2025-26 | Mesurée **aux États-Unis**, pas en France (même composition de vaccin, population différente). 2020-21 non estimée. 2024-25 et 2025-26 préliminaires, avec un autre réseau d'étude. |

### Fusion des sources

- **Clé commune : la saison**, de la semaine 35 à la semaine 34 de l'année suivante. Pour la vaccination, l'année *N* du fichier correspond à la saison *N*/*N*+1.
- **Clé géographique : le code INSEE des régions 2016**, utilisé par Sentinelles comme par Santé publique France. On garde les 13 régions métropolitaines.
- Le pipeline calcule pour chaque saison et chaque zone : **pic, semaine du pic, cumul et durée** de l'épidémie (table `indicateur_saison`). Pour FluNet, il calcule la **part estimée de H1N1, de H3N2 et de B** parmi les virus détectés (les virus A non sous-typés sont répartis comme les A sous-typés de la saison) et le **sous-type dominant**.
- Les croisements portent sur ces tables par saison, jamais directement sur les données hebdomadaires.

### Plan de secours

| Risque | Solution prévue |
|---|---|
| La série grippe d'après 2020 est jugée trop différente | Analyses principales sur 1984-85 → 2019-20 ; après 2020, affichage séparé avec un avertissement, ou utilisation de l'indicateur IRA (n° 25, disponible depuis 2020). |
| Croisement régional trop bruité (10 saisons seulement) | Repli sur la série nationale 2008-09 → 2023-24 (16 saisons), en signalant le changement de méthode de 2016. |
| Trop peu de virus sous-typés certaines saisons | Sous-type dominant calculé seulement si au moins 100 virus A sont sous-typés dans la saison (exclut 2020-21). |
| Efficacité américaine contestée comme proxy | Indicateur de remplacement tiré de la composition : « la souche H3N2 du vaccin a-t-elle changé par rapport à l'année précédente ? ». Les estimations européennes I-MOVE/VEBIS (Eurosurveillance) restent une piste, mais elles sont hétérogènes d'une saison à l'autre. |
| Une source change de format ou disparaît | Fichiers bruts conservés avec leur date de téléchargement. Le site public fonctionne avec des JSON statiques, même sans API. |

## 4. Travaux connexes et inspirations

| Travail | Points forts | Ce que l'on peut améliorer |
|---|---|---|
| **Site du réseau Sentinelles** — https://www.sentiweb.fr | Données officielles et historiques, carte et courbe de la semaine, téléchargement libre | Une maladie à la fois. Aucun lien avec la vaccination ou les virus. Comparaison entre saisons limitée. |
| **Nextstrain, grippe saisonnière** — https://nextstrain.org/seasonal-flu/h3n2/ha/2y | Suivi en temps réel de l'évolution du virus : arbre, carte et fréquence des sous-clades, très interactif | Pensé pour des experts. Ne montre pas l'impact sur le nombre de malades ni la vaccination. |
| **Graphiques FluNet de l'OMS** — https://worldhealthorg.shinyapps.io/flunetchart/ | Détections par sous-type pour chaque pays et chaque semaine | Pas d'incidence clinique ni de contexte vaccinal. Interface technique, sans explication. |
| **Odissé, Santé publique France** — https://datasantepubliquefrance.opendatasoft.com | Couvertures vaccinales par région et par département, avec export ouvert | Tableaux et cartes simples, sans mise en relation avec la force des épidémies. |
| **Article scientifique** — Dos Santos G. et al., « Influenza: Can we cope better with the unpredictable? », *Human Vaccines & Immunotherapeutics*, 2015, https://pmc.ncbi.nlm.nih.gov/articles/PMC4964641 | Compare, saison par saison, les virus en circulation dans l'hémisphère Nord et les souches recommandées par l'OMS | Tableaux statiques. Pas de lien avec l'intensité des hivers en France. |

**Ce que notre projet apporte :** réunir ces quatre sources sur une même ligne de temps, au niveau régional, et en tirer des conclusions expliquées (articles), lisibles par un non-spécialiste.

## 5. Premières pistes de conception

| Vue | Encodage envisagé | Tâche |
|---|---|---|
| **Calendrier des épidémies** | Carte de chaleur : une ligne par saison, une colonne par semaine, couleur = taux d'incidence (échelle séquentielle à une teinte). Choix de la maladie. | T1 |
| **Comparateur de saisons** | Courbes superposées : la saison choisie en couleur, les autres en gris, médiane historique en pointillés. Rupture de 2020 marquée. | T1 |
| **Carte + nuage de points** | Carte des 13 régions (couleur = couverture des 65 ans et plus) liée à un nuage « couverture ↔ pic » : survoler une région met son point en évidence, et inversement. Curseur de saison. | T2 |
| **Virus et vaccin** | Barres empilées des sous-types par saison (H1N1 / H3N2 / B), frise des changements de souche du vaccin, efficacité avec son intervalle de confiance, alignés sur la même échelle de temps que l'intensité. | T3 |
| **Tableau de bord** | Choix d'un graphique et de ses filtres → analyse enregistrée → article rédigé en Markdown → validation par un admin → publication. | Analystes |

Règles communes : une seule échelle par axe (jamais deux axes Y), info-bulle au survol sur chaque vue, légende toujours présente, rupture de méthode de 2020 indiquée partout où elle s'applique, et rappel que **corrélation n'est pas causalité**.

## 6. Choix techniques

| Couche | Choix | Raison |
|---|---|---|
| Visualisations | **D3.js v7**, pour tous les graphiques | Imposé par l'UE ; contrôle total de l'encodage et des interactions |
| Interface | React + Vite + TypeScript, routage par `#` | Compatible avec GitHub Pages ; composants réutilisables entre site public et tableau de bord |
| Données | Pipeline Python (pandas) → PostgreSQL | Sources hétérogènes à nettoyer et fusionner, calculs par saison |
| API | FastAPI + SQLAlchemy + Alembic, comptes avec JWT | Rôles analyste/admin et circuit des articles |
| Publication | Site sur GitHub Pages ; API sur Render, base PostgreSQL sur Neon ; copie JSON des données | Le site public reste fonctionnel même sans serveur (exigence du rendu final) |
| Mise à jour | Tâche GitHub Actions chaque lundi : téléchargement, calculs, base et JSON du site | Données toujours à jour sans intervention |
| Qualité | Tests (pytest, vitest) et intégration continue GitHub Actions | Vérifier chaque modification avant de la fusionner |

## 7. Organisation du groupe

**Communication** : **WhatsApp** pour les échanges courts au quotidien, **Discord** pour les appels et le travail à distance, et des **échanges en présentiel** à la faculté. Pour le code : **GitHub**, avec une branche par tâche et une pull request relue par l'autre membre et vérifiée par l'intégration continue avant chaque fusion.

**Sessions de travail hors séances** : **deux séances communes par semaine**, en plus des séances banalisées du 15/12 et du 06/01, jusqu'à la soutenance du 15/01.

**Répartition des rôles** (chacun contribue aussi au code D3 et à la conception, et relit le travail de l'autre) :

| Membre | Rôle principal | Lot |
|---|---|---|
| Ghiles HACID | Nettoyage des données, pipeline, croisements, backend (API, comptes, articles) | 1 et 2 |
| Youcef HOUACHE | Développement D3 des vues publiques, interface du tableau de bord et des articles | 3 et 4 |
| Tous les deux | Design (esquisses), documentation, cahier d'avancement, rédaction des articles | — |

**Jalons**

| Date | Jalon |
|---|---|
| 01/12 | Sujet validé, dépôt et site en place ✅ |
| 08/12 | Ce document de cadrage ✅ |
| 15/12 | Peer-review ; données en ligne (API + base) ✅ et premières vues D3 ✅ |
| 06/01 | Version quasi complète : 4 vues ✅, tableau de bord ✅, premiers articles ✅ ; corrections après le peer-review |
| 15/01 | Soutenance (démo dans le navigateur) |
| 23/01 | Rendu final |

## 8. Esquisses initiales

### Maquettes numériques

Dessinées en D3.js avec les **vraies données** (Sentinelles, Santé publique France, FluNet, OMS, CDC), pour vérifier que chaque vue est lisible avant de la coder. Les pastilles violettes numérotées décrivent les interactions prévues.

**1. Calendrier des épidémies (T1).** 42 hivers × 52 semaines. La ligne pointillée marque la rupture de méthode de mars 2020.

![Maquette 1 — calendrier des épidémies](images/maquette-1-calendrier.png)

**2. Comparateur de saisons (T1).** Deux hivers en couleur, les autres en gris, la médiane 2000-2020 en pointillés, et une fiche avec le classement de l'hiver.

![Maquette 2 — comparateur de saisons](images/maquette-2-comparateur.png)

**3. Vaccination et force de l'hiver par région (T2).** Carte et nuage de points liés, curseur de saison, coefficient de corrélation avec son avertissement.

![Maquette 3 — vaccination et pic de grippe par région](images/maquette-3-vaccination-regions.png)

**4. Virus et vaccin (T3).** Trois graphiques alignés sur les mêmes saisons, chacun avec sa propre échelle (pas de double axe) : intensité, sous-types, efficacité. Les ▲ marquent les changements de souche H3N2.

![Maquette 4 — virus, vaccin et intensité](images/maquette-4-virus-et-vaccin.png)

**5. Tableau de bord (analystes et admin).** Analyses enregistrées, rédaction d'un article avec un graphique inséré, validation par un administrateur.

![Maquette 5 — tableau de bord](images/maquette-5-tableau-de-bord.png)

**6. Connexion (analystes).** Écran coupé en deux : présentation du projet à gauche, formulaire à droite. Pas d'inscription : les comptes sont créés par un administrateur.

![Maquette 6 — connexion](images/maquette-6-connexion.png)

### Organisation retenue

Nous avons comparé trois organisations du site :

| Piste | Avantages | Inconvénients |
|---|---|---|
| Un écran par question | Clair, une vue par tâche | Les liens entre T1, T2 et T3 se voient mal |
| Un récit qui défile | Guide le grand public | Peu d'exploration libre |
| Un tableau de bord unique | Toutes les vues liées, idéal pour un analyste | Trop dense pour le grand public |

La version retenue combine les trois : un **accueil** qui pose la question, **une vue par tâche** (page Explorer), des **articles** commentés et un **tableau de bord** pour les analystes.

### Écrans Figma

Les maquettes ont ensuite été reprises dans Figma sous forme d'écrans complets du site (charte : police Inter, bleu `#2a78d6`, orange `#eb6834` pour A(H3N2) et la sélection, vert d'eau `#1baf7a` pour B), construits à partir des données réelles.

**Accueil.** La question, quatre chiffres clés, les quatre vues et les derniers articles.

![Figma — accueil](images/figma-01-accueil.jpg)

**Explorer : calendrier et comparateur (T1).**

![Figma — calendrier et comparateur](images/figma-02-explorer-calendrier-comparateur.jpg)

**Explorer : vaccination par région (T2).** Carte et nuage liés : survoler une région met son point en évidence.

![Figma — vaccination](images/figma-03-explorer-vaccination.jpg)

**Explorer : virus et vaccin (T3).** Part estimée de chaque sous-type, efficacité du vaccin et changements de souche.

![Figma — virus et vaccin](images/figma-04-explorer-virus-vaccin.jpg)

**Articles.** L'article le plus récent à la une, filtres par thème et recherche.

![Figma — articles](images/figma-05-articles.jpg)

**Article.** Texte à gauche, graphiques à droite avec un onglet par graphique.

![Figma — article](images/figma-06-article-deux-colonnes.jpg)

**Connexion et tableau de bord.**

![Figma — connexion](images/figma-07-connexion.jpg)

![Figma — tableau de bord](images/figma-08-tableau-de-bord.jpg)

---

### Sources citées

- Réseau Sentinelles, données et métadonnées : https://www.sentiweb.fr/meta.json
- Santé publique France, couverture vaccinale grippe par groupe d'âge : https://www.santepubliquefrance.fr/determinants-de-sante/vaccination/articles/donnees-de-couverture-vaccinale-grippe-par-groupe-d-age
- Santé publique France, Odissé (couvertures vaccinales des adolescents et adultes, par région et par département) : https://datasantepubliquefrance.opendatasoft.com
- OMS, FluNet : https://www.who.int/tools/flunet
- OMS / EMA, composition des vaccins 2026-27 : https://www.ema.europa.eu/et/news/eu-recommendations-2026-2027-seasonal-flu-vaccine-composition
- CDC, efficacité vaccinale des saisons passées : https://www.cdc.gov/flu-vaccines-work/php/effectiveness-studies/past-seasons-estimates.html
- Contours des régions (maquette 3) : france-geojson, https://github.com/gregoiredavid/france-geojson
