/**
 * Articles publiés (les conclusions des analystes, validées par un admin).
 * Le plus récent est mis à la une avec un aperçu de son graphique ; les autres suivent en cartes.
 * Filtres par thème (déduit du graphique principal) et recherche dans le titre, le chapeau et le texte.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import GraphiqueAnalyse from '../analyses/GraphiqueAnalyse'
import { lireArticlesPublies } from '../api/donnees'
import type { Article } from '../api/types'
import {
  graphiquesArticle,
  ICONES_THEMES,
  normaliser,
  tempsLecture,
  THEMES,
  type Theme,
  themeArticle,
} from '../articles/segments'
import { formatDateCourte } from '../charts/format'
import { API_CONFIGUREE } from '../config'

function Meta({ article }: { article: Article }) {
  return (
    <span className="carte-article-meta">
      {article.auteurNom}
      {article.publieLe && `, ${formatDateCourte(new Date(article.publieLe))}`} · {tempsLecture(article)} min de lecture
    </span>
  )
}

export default function Articles() {
  const [articles, setArticles] = useState<Article[] | null>(null)
  const [theme, setTheme] = useState<Theme | 'Tous'>('Tous')
  const [recherche, setRecherche] = useState('')

  useEffect(() => {
    let actif = true
    let depuisApi = false
    const afficher = (liste: Article[]) => actif && setArticles(liste)
    lireArticlesPublies((liste) => {
      depuisApi = true
      afficher(liste)
    }).then((liste) => !depuisApi && afficher(liste))
    return () => {
      actif = false
    }
  }, [])

  const tries = useMemo(
    () => [...(articles ?? [])].sort((a, b) => (b.publieLe ?? '').localeCompare(a.publieLe ?? '')),
    [articles],
  )
  const themesPresents = THEMES.filter((t) => tries.some((a) => themeArticle(a) === t))
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean)
  const visibles = tries.filter((a) => {
    if (theme !== 'Tous' && themeArticle(a) !== theme) return false
    const contenu = normaliser(`${a.titre} ${a.chapeau} ${a.texte}`)
    return mots.every((m) => contenu.includes(m))
  })
  const [une, ...autres] = visibles
  const graphiqueUne = une && graphiquesArticle(une)[0]

  return (
    <section className="page-articles">
      <h1>Articles</h1>
      <p className="chapeau">
        Ce que montrent les données, rédigé par les analystes à partir des vues et relu par un administrateur avant
        publication. Chaque article garde ses graphiques interactifs.
      </p>

      {articles === null && <p className="chargement">Chargement des articles…</p>}
      {articles !== null && tries.length === 0 && (
        <p className="tdb-vide">
          {API_CONFIGUREE
            ? 'Aucun article publié pour l’instant.'
            : 'Les articles sont servis par l’API, qui n’est pas configurée ici.'}{' '}
          En attendant, <Link to="/explorer">explorez les données</Link>.
        </p>
      )}

      {tries.length > 0 && (
        <div className="articles-outils">
          <div className="onglets" role="tablist" aria-label="Thème">
            {(['Tous', ...themesPresents] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={t === theme}
                className={t === theme ? 'actif' : ''}
                onClick={() => setTheme(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="recherche"
            placeholder="Rechercher un article"
            aria-label="Rechercher un article"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
      )}

      {tries.length > 0 && visibles.length === 0 && (
        <p className="tdb-vide">
          Aucun article ne correspond.{' '}
          <button
            type="button"
            className="lien-action"
            onClick={() => {
              setTheme('Tous')
              setRecherche('')
            }}
          >
            Tout afficher
          </button>
        </p>
      )}

      {une && (
        <Link to={`/articles/${une.id}`} className="article-une">
          <span className="article-une-texte">
            <span className="article-une-etiquette">{theme === 'Tous' && !recherche ? 'À la une' : themeArticle(une)}</span>
            <span className="article-une-titre">{une.titre}</span>
            {une.chapeau && <span className="carte-article-chapeau">{une.chapeau}</span>}
            <Meta article={une} />
          </span>
          {graphiqueUne && (
            <span className="article-une-apercu" aria-hidden="true">
              <GraphiqueAnalyse typeGraphique={graphiqueUne.typeGraphique} config={graphiqueUne.config} />
            </span>
          )}
        </Link>
      )}

      {autres.length > 0 && (
        <ul className="cartes-articles grille-articles">
          {autres.map((a) => {
            const t = themeArticle(a)
            return (
              <li key={a.id}>
                <Link to={`/articles/${a.id}`} className="carte-article">
                  <span className="carte-article-theme">
                    <img src={`${import.meta.env.BASE_URL}icones/${ICONES_THEMES[t]}`} alt="" width={20} height={20} />
                    {t}
                  </span>
                  <span className="carte-article-titre">{a.titre}</span>
                  {a.chapeau && <span className="carte-article-chapeau">{a.chapeau}</span>}
                  <Meta article={a} />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
