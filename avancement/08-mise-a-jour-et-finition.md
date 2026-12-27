# Étape 8 — Mise à jour automatique, interface et finition (03/12 → 26/12/2026)

**Fait**
- **Mise à jour automatique** : chaque lundi, GitHub Actions télécharge les sources, recalcule, remplit la base et
  republie le site (`.github/workflows/donnees.yml`).
- **Virus dominant corrigé** : les virus A non sous-typés sont répartis entre H1N1 et H3N2. Avant, B paraissait
  dominant 8 saisons sur 17, dont 2014-15, qui est un hiver H3N2.
- **Interface** : fond blanc, accueil court, page « Le projet », phrase « À retenir » calculée sous chaque vue, liens
  directs vers une vue réglée, plusieurs graphiques par article.
- **Vue Synthèse** (`charts/facteurs.ts`) : la force de chaque hiver face à quatre facteurs, pour répondre à la
  question centrale.
- **Vues Avant/après Covid et Régions**, et graphique « prévoir en décembre » pour les articles (`charts/totaux.ts`,
  `charts/regions.ts`, `charts/decembre.ts`). Les chiffres clés cités sont recalculés par `charts/decouvertes.test.ts`.
- **Incertitude et mesure** : intervalle de confiance à 95 % sur le comparateur ; classement par le pic et par le total.
- **Données sous les graphiques** : tableau et export CSV.
- **Panne de l'API** : l'offre gratuite de Render s'endort et met environ 50 s à repartir. Le site lit la copie JSON si
  l'API n'a pas répondu en 1,5 s ; les articles ont aussi leur copie.
- **Gestion des articles** : un admin prépare, publie, modifie, cache, republie ou supprime tous les articles depuis le
  tableau de bord, avec un aperçu (statut `cache`, route `/cacher`).
- **Accessibilité** : audit axe-core sur cinq pages publiques, ordinateur et mobile, sans erreur restante.
- **API** : réponses compressées, 10 essais de mot de passe au plus en 5 minutes.
- Tests : 55 (site), 18 (API), 31 (pipeline).

**Ce que montrent les données**
- Sur 17 hivers (2008-09 → 2025-26, sans 2020-21), aucun facteur pris seul n'a de lien net avec le pic : efficacité du
  vaccin r = −0,04, couverture des 65 ans et plus r = 0,33 (16 hivers), moment du pic r = −0,18. Il faudrait environ 0,48
  pour se distinguer du hasard.
- La mesure compte : 2024-25 est 23e par le pic, mais 6e par le total.
- **Gastro** : pic en semaine 1 ou 2 pour 24 saisons sur 29 jusqu'à 2019-20, aucune des 6 suivantes ; total −44 % depuis
  2021-22 (par rapport à 2010-19). La baisse avait commencé avant : −19 % par rapport à la tendance prolongée.
- **Île-de-France** : grippe en avance 16 hivers sur 18, de 4,6 jours en médiane. Vérifié avec quatre autres
  définitions (toute la saison, semaine du pic, passage à la moitié du pic, avant et après le Covid) : même sens.
  Presque rien avant 2007.
- **Prévoir en décembre** : corrélation de rangs 0,01 depuis 1997-98 (26 hivers), 0,28 sur 36 hivers.
- **Gastro par région** : Provence-Alpes-Côte d'Azur dans les trois premières 15 hivers sur 18, Hauts-de-France 14.

**Décisions**
- Un résultat n'est publié que s'il résiste à un changement de méthode ou de période ; les nuances sont dans l'article.
- Pas de modèle prédictif : 17 hivers ne permettent pas de séparer l'effet de chaque facteur.
- 2020-21 est affiché mais exclu des calculs : il n'y a presque pas eu de grippe pendant le Covid.

**Reste à faire**
- Répétition de la démonstration, puis soutenance le 15 janvier et rendu final le 23 janvier.
