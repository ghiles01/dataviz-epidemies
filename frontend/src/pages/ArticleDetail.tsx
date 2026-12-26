/**
 * Un article publié : titre, chapeau, texte Markdown et graphiques D3 interactifs redessinés à partir des analyses.
 *
 * Écran large : le texte à gauche, les graphiques à droite dans un panneau qui reste visible pendant la lecture,
 * avec un onglet par graphique. Chaque ligne [graphique] ou [graphique:N] du texte devient un renvoi : le cliquer
 * (ou l'atteindre en lisant) affiche le graphique correspondant.
 * Écran étroit : une seule colonne, chaque graphique à sa place dans le texte.
 */
import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import { Link, useParams } from 'react-router-dom'
import GraphiqueAnalyse from '../analyses/GraphiqueAnalyse'
import { ErreurApi } from '../api/client'
import { lireArticlePublie } from '../api/donnees'
import type { Analyse, Article } from '../api/types'
import { graphiquesArticle, indexGraphique, segmenterTexte, tempsLecture, themeArticle } from '../articles/segments'
import { formatDateCourte } from '../charts/format'
import { decrireAnalyse } from '../charts/registre'

const ECRAN_LARGE = '(min-width: 1000px)'

function messageErreur(e: unknown): string {
  if (e instanceof ErreurApi && e.statut === 404) return 'Cet article n’existe pas ou n’est pas publié.'
  if (e instanceof ErreurApi && e.statut === 0) return 'Les articles sont servis par l’API, qui n’est pas configurée ici.'
  return 'Impossible de charger l’article : le serveur peut mettre jusqu’à une minute à se réveiller, réessayez.'
}

function useEcranLarge(): boolean {
  const [large, setLarge] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(ECRAN_LARGE).matches)
  useEffect(() => {
    const requete = window.matchMedia?.(ECRAN_LARGE)
    if (!requete) return
    const changer = () => setLarge(requete.matches)
    requete.addEventListener('change', changer)
    return () => requete.removeEventListener('change', changer)
  }, [])
  return Boolean(large)
}

function Figure({ analyse }: { analyse: Analyse }) {
  return (
    <figure className="article-graphique">
      <GraphiqueAnalyse typeGraphique={analyse.typeGraphique} config={analyse.config} />
      <figcaption>
        {analyse.titre} · {decrireAnalyse(analyse.typeGraphique, analyse.config)}. Survolez le graphique pour lire les
        valeurs.
      </figcaption>
    </figure>
  )
}

export default function ArticleDetail() {
  const { id } = useParams()
  const numero = Number(id)
  const [etat, setEtat] = useState<{ id: number; article?: Article; erreur?: string } | null>(null)
  const [actif, setActif] = useState(0)
  const large = useEcranLarge()
  const texteRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let vivant = true
    const charger = Number.isInteger(numero) ? lireArticlePublie(numero) : Promise.reject(new ErreurApi(404, ''))
    charger
      .then((article) => {
        if (!vivant) return
        setEtat({ id: numero, article })
        setActif(0)
        document.title = `${article.titre} · 40 ans d'épidémies en France`
      })
      .catch((e: unknown) => vivant && setEtat({ id: numero, erreur: messageErreur(e) }))
    return () => {
      vivant = false
    }
  }, [numero])

  // En lisant, le renvoi qui passe le milieu de l'écran choisit le graphique affiché à droite.
  useEffect(() => {
    const zone = texteRef.current
    if (!large || !zone || typeof IntersectionObserver === 'undefined') return
    const observateur = new IntersectionObserver(
      (entrees) => {
        const visible = entrees.find((e) => e.isIntersecting)
        const index = Number((visible?.target as HTMLElement | undefined)?.dataset.graphique)
        if (visible && index >= 0) setActif(index)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    zone.querySelectorAll('[data-graphique]').forEach((el) => observateur.observe(el))
    return () => observateur.disconnect()
  }, [large, etat])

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
  const graphiques = graphiquesArticle(a)
  const segments = segmenterTexte(a.texte)
  const places = new Set(
    segments.flatMap((s) => (s.type === 'graphique' ? [indexGraphique(graphiques, a, s.id)] : [])).filter((i) => i >= 0),
  )
  const deuxColonnes = large && graphiques.length > 0
  const courant = graphiques[Math.min(actif, graphiques.length - 1)]

  const texte = segments.map((s, i) => {
    if (s.type === 'texte') return <Markdown key={i}>{s.markdown}</Markdown>
    const index = indexGraphique(graphiques, a, s.id)
    if (index < 0) return null
    if (!deuxColonnes) return <Figure key={i} analyse={graphiques[index]} />
    return (
      <button
        key={i}
        type="button"
        className={`renvoi-graphique${index === actif ? ' actif' : ''}`}
        data-graphique={index}
        onClick={() => setActif(index)}
      >
        <span className="renvoi-numero">{index + 1}</span>
        {graphiques[index].titre}
      </button>
    )
  })
  // Graphiques non placés dans le texte : à la fin en une colonne (les onglets les montrent en deux colonnes).
  const restants = graphiques.filter((_, i) => !places.has(i))

  return (
    <article className={`article${deuxColonnes ? ' article-deux-colonnes' : ''}`}>
      <header className="article-entete">
        {retour}
        <p className="article-theme">{themeArticle(a)}</p>
        <h1>{a.titre}</h1>
        {a.chapeau && <p className="article-chapeau">{a.chapeau}</p>}
        <p className="article-meta">
          Par {a.auteurNom}
          {a.publieLe && `, publié le ${formatDateCourte(new Date(a.publieLe))}`} · {tempsLecture(a)} min de lecture
        </p>
      </header>

      <div className="article-corps">
        <div className="article-texte" ref={texteRef}>
          {texte}
          {!deuxColonnes && restants.map((g) => <Figure key={g.id} analyse={g} />)}
          <p className="article-rappel">
            Corrélation n’est pas causalité : ces observations décrivent des données de surveillance et ne prouvent pas,
            à elles seules, la cause d’un hiver plus ou moins fort.
          </p>
        </div>

        {deuxColonnes && courant && (
          <aside className="article-panneau" aria-label="Graphiques de l’article">
            {graphiques.length > 1 && (
              <div className="onglets" role="tablist">
                {graphiques.map((g, i) => (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={i === actif}
                    className={i === actif ? 'actif' : ''}
                    onClick={() => setActif(i)}
                  >
                    {i + 1}. {g.titre}
                  </button>
                ))}
              </div>
            )}
            <Figure key={courant.id} analyse={courant} />
            <Link to="/explorer" className="lien-explorer">
              Explorer ces données
            </Link>
          </aside>
        )}
      </div>
    </article>
  )
}
