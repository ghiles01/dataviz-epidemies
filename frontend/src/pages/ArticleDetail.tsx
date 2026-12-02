/**
 * Un article publié : titre, chapeau, texte Markdown mis en forme et graphique D3 interactif,
 * redessiné à partir de l'analyse liée (à la place de la ligne [graphique], sinon après le texte).
 */
import { useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import { Link, useParams } from 'react-router-dom'
import GraphiqueAnalyse from '../analyses/GraphiqueAnalyse'
import { ErreurApi } from '../api/client'
import { lireArticlePublie } from '../api/donnees'
import type { Article } from '../api/types'
import { decouperTexte } from '../articles/decouperTexte'
import { formatDateCourte } from '../charts/format'
import { decrireAnalyse } from '../charts/registre'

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
    let actif = true
    const charger = Number.isInteger(numero) ? lireArticlePublie(numero) : Promise.reject(new ErreurApi(404, ''))
    charger
      .then((article) => actif && setEtat({ id: numero, article }))
      .catch((e: unknown) => actif && setEtat({ id: numero, erreur: messageErreur(e) }))
    return () => {
      actif = false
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

  const a = etat.article
  const { avant, apres } = decouperTexte(a.texte)
  const graphique = a.analyse && (
    <figure className="article-graphique">
      <GraphiqueAnalyse typeGraphique={a.analyse.typeGraphique} config={a.analyse.config} />
      <figcaption>
        {a.analyse.titre} · {decrireAnalyse(a.analyse.typeGraphique, a.analyse.config)}. Graphique interactif :
        survolez-le pour lire les valeurs.
      </figcaption>
    </figure>
  )

  return (
    <article className="article">
      {retour}
      <h1>{a.titre}</h1>
      {a.chapeau && <p className="article-chapeau">{a.chapeau}</p>}
      <p className="article-meta">
        Par {a.auteurNom}
        {a.publieLe && `, publié le ${formatDateCourte(new Date(a.publieLe))}`}
      </p>
      <div className="article-texte">
        <Markdown>{avant}</Markdown>
        {graphique}
        {apres && <Markdown>{apres}</Markdown>}
      </div>
      <p className="article-rappel">
        Corrélation n’est pas causalité : ces observations décrivent des données de surveillance et ne prouvent pas, à
        elles seules, la cause d’un hiver plus ou moins fort.
      </p>
    </article>
  )
}
