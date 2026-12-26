/** Textes de la page « Le projet » (public, tâches, choix des graphiques, architecture, limites, sources). */

export const TACHES = [
  {
    code: 'T1',
    titre: 'Classer les hivers',
    question: 'Quels hivers ont été les plus forts depuis 1984, et où se situe le dernier ?',
    vues: 'Calendrier, comparateur',
  },
  {
    code: 'T2',
    titre: 'Relier vaccination et force de l’hiver',
    question: 'Les régions moins vaccinées ont-elles des hivers plus forts ? (13 régions × 10 saisons)',
    vues: 'Carte, nuage de points',
  },
  {
    code: 'T3',
    titre: 'Relier virus, vaccin et force de l’hiver',
    question: 'Les hivers dominés par H3N2, ou mal couverts par le vaccin, sont-ils plus forts ?',
    vues: 'Sous-types, efficacité du vaccin',
  },
]

/** Pourquoi chaque graphique : la tâche, la forme choisie, ce qu'on a écarté. */
export const CHOIX = [
  {
    vue: 'calendrier',
    titre: 'Calendrier thermique',
    pourquoi:
      '43 hivers × 52 semaines sur un seul écran. Une seule teinte, du clair au foncé : l’œil lit « plus foncé = plus fort ». La rupture de 2020 est marquée.',
    ecarte: '43 courbes superposées (illisible), carte animée (deux hivers impossibles à comparer).',
  },
  {
    vue: 'comparateur',
    titre: 'Comparateur de courbes',
    pourquoi:
      'La position sur un axe commun est ce que l’œil compare le mieux. Les autres hivers restent en gris pour le contexte, la fiche donne le chiffre exact et le rang.',
    ecarte: 'Lire une valeur précise dans la couleur du calendrier.',
  },
  {
    vue: 'vaccination',
    titre: 'Carte et nuage de points liés',
    pourquoi:
      'La carte répond au « où ? », le nuage au lien entre deux variables. Le survol relie les deux. Le coefficient est affiché avec ses limites.',
    ecarte: 'Une carte seule, qui compare mal deux variables à la fois.',
  },
  {
    vue: 'virus-vaccin',
    titre: 'Sous-types et efficacité du vaccin',
    pourquoi:
      'Barres à 100 % pour les parts de virus, couleurs fixes (H3N2 toujours orange). L’efficacité est un graphique séparé, aligné sur les mêmes saisons.',
    ecarte: 'Le camembert (un par saison, angles difficiles à comparer) et le double axe Y.',
  },
  {
    vue: 'covid',
    titre: 'Total par saison, avant et après',
    pourquoi: 'Des barres pour comparer des quantités, et une bande qui montre la normale d’avant le Covid.',
    ecarte: 'Une moyenne seule, qui cacherait les écarts d’une saison à l’autre.',
  },
  {
    vue: 'regions',
    titre: 'Points par région',
    pourquoi: 'Un point par hiver : on voit si une région est en avance à chaque fois ou une seule fois. Les régions sont triées.',
    ecarte: 'Une carte animée, où l’œil ne peut pas compter les hivers.',
  },
  {
    vue: 'facteurs',
    titre: 'Synthèse en quatre panneaux',
    pourquoi:
      'Même échelle verticale partout : on compare quatre facteurs d’un coup d’œil. Le survol suit un hiver dans tous les panneaux.',
    ecarte: 'Un modèle prédictif : 17 hivers ne suffisent pas pour séparer l’effet de chaque facteur.',
  },
]

export const ETAPES_ARCHITECTURE = [
  { titre: 'Sources', detail: 'Sentinelles, Santé publique France, OMS, CDC' },
  { titre: 'Pipeline Python', detail: 'GitHub Actions, chaque lundi : téléchargement, contrôles, calculs' },
  { titre: 'Base PostgreSQL', detail: 'Neon (Francfort)' },
  { titre: 'API FastAPI', detail: 'Render : données, comptes, analyses, articles' },
  { titre: 'Site React + D3', detail: 'GitHub Pages, avec une copie des données en JSON si l’API ne répond pas' },
]

export const LIMITES = [
  "Les taux d'incidence sont des estimations du réseau Sentinelles (avec un intervalle de confiance), pas des comptages.",
  "Depuis mars 2020, la grippe est estimée à partir de l'indicateur « infection respiratoire aiguë » : les hivers d'avant et d'après se comparent avec prudence.",
  "L'hiver 2020-21 n'a quasiment pas eu de grippe (Covid) : il fausse les comparaisons et l'efficacité du vaccin n'y est pas estimée.",
  "L'efficacité du vaccin est mesurée aux États-Unis (CDC) : c'est une approximation pour la France.",
  'La vaccination par région ne commence qu’en 2016-17 : 13 régions × 10 saisons, un coefficient de corrélation reste fragile.',
  "Une corrélation n'est pas une cause : l'âge de la population, la densité ou le virus en circulation jouent aussi.",
]

export const PERSPECTIVES = [
  'Ajouter les passages aux urgences et les hospitalisations pour grippe, qui mesurent la gravité et pas seulement le nombre de malades.',
  'Ajouter le VRS et le Covid, qui circulent en même temps que la grippe depuis 2020.',
  'Descendre au niveau des départements quand les données le permettent.',
  'Prévoir le pic de l’hiver en cours à partir des premières semaines de la saison.',
]

// Adresses reprises de docs/donnees.md (les sources réellement téléchargées par le pipeline).
export const SOURCES: { nom: string; detail: string; url?: string }[] = [
  { nom: 'Réseau Sentinelles (Inserm, Sorbonne Université)', detail: 'incidence hebdomadaire de la grippe, de la gastro-entérite et de la varicelle', url: 'https://www.sentiweb.fr/' },
  {
    nom: 'Santé publique France',
    detail: 'couverture vaccinale contre la grippe, par région et par groupe d’âge',
    url: 'https://www.santepubliquefrance.fr/determinants-de-sante/vaccination/articles/donnees-de-couverture-vaccinale-grippe-par-groupe-d-age',
  },
  { nom: 'OMS FluNet', detail: 'virus grippaux détectés en France, par sous-type' },
  { nom: 'OMS', detail: 'composition recommandée des vaccins (hémisphère Nord)' },
  {
    nom: 'CDC',
    detail: 'efficacité du vaccin contre la grippe (États-Unis)',
    url: 'https://www.cdc.gov/flu-vaccines-work/php/effectiveness-studies/past-seasons-estimates.html',
  },
]
