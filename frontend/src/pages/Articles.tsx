/** Articles publiés (les conclusions des analystes, validées par un admin), du plus récent au plus ancien. */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { lireArticlesPublies } from '../api/donnees'
import type { Article } from '../api/types'
import { formatDateCourte } from '../charts/format'
import { decrireAnalyse } from '../charts/registre'
import { API_CONFIGUREE } from '../config'

export default function Articles() {
  const [articles, setArticles] = useState<Article[] | null>(null)

  useEffect(() => {
    lireArticlesPublies().then(setArticles)
  }, [])

  const tries = [...(articles ?? [])].sort((a, b) => (b.publieLe ?? '').localeCompare(a.publieLe ?? ''))

  return (
    <section className="page-articles">
      <h1>Articles</h1>
      <p className="chapeau">
        Ce que montrent les données, rédigé par les analystes à partir des vues et relu par un administrateur avant
        publication. Chaque article garde son graphique interactif.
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

      <ul className="cartes-articles">
        {tries.map((a) => (
          <li key={a.id}>
            <Link to={`/articles/${a.id}`} className="carte-article">
              <span className="carte-article-titre">{a.titre}</span>
              {a.chapeau && <span className="carte-article-chapeau">{a.chapeau}</span>}
              <span className="carte-article-meta">
                {a.auteurNom}
                {a.publieLe && ` · ${formatDateCourte(new Date(a.publieLe))}`}
                {a.analyse && ` · ${decrireAnalyse(a.analyse.typeGraphique, a.analyse.config)}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
