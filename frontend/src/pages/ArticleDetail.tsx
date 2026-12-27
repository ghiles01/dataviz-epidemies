/** Page publique d'un article (#/articles/:id) ; la mise en page est dans articles/VueArticle.tsx. */
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErreurApi } from '../api/client'
import { lireArticlePublie } from '../api/donnees'
import type { Article } from '../api/types'
import VueArticle from '../articles/VueArticle'

function messageErreur(e: unknown): string {
  if (e instanceof ErreurApi && e.statut === 404) return 'Cet article n’existe pas ou n’est pas publié.'
  if (e instanceof ErreurApi && e.statut === 0) return 'Les articles sont servis par l’API, qui n’est pas configurée ici.'
  return 'Impossible de charger l’article : le serveur peut mettre jusqu’à une minute à se réveiller, réessayez.'
}

export default function ArticleDetail() {
  const { id } = useParams()
  const numero = Number(id)
  const [etat, setEtat] = useState<{ id: number; article?: Article; erreur?: string } | null>(null)

  useEffect(() => {
    let vivant = true
    let depuisApi = false
    const afficher = (article: Article | null) => {
      if (!vivant) return
      if (!article) return setEtat({ id: numero, erreur: messageErreur(new ErreurApi(404, '')) })
      // La copie de secours et l'API donnent souvent le même contenu : ne pas redessiner pour rien.
      setEtat((e) => (e?.id === numero && JSON.stringify(e.article) === JSON.stringify(article) ? e : { id: numero, article }))
      document.title = `${article.titre} · 40 ans d'épidémies en France`
    }
    const charger = Number.isInteger(numero)
      ? lireArticlePublie(numero, (article) => {
          depuisApi = true
          afficher(article)
        })
      : Promise.reject(new ErreurApi(404, ''))
    charger
      .then((article) => !depuisApi && afficher(article))
      .catch((e: unknown) => vivant && setEtat({ id: numero, erreur: messageErreur(e) }))
    return () => {
      vivant = false
    }
  }, [numero])

  const retour = (
    <Link to="/articles" className="lien-retour">
      ← Tous les articles
    </Link>
  )
  if (etat?.id !== numero && !Number.isNaN(numero)) return <p className="chargement">Chargement de l’article…</p>
  if (!etat?.article)
    return (
      <section>
        {retour}
        <p className="erreur">{etat?.erreur ?? messageErreur(null)}</p>
      </section>
    )
  return <VueArticle key={etat.article.id} article={etat.article} retour={retour} />
}
