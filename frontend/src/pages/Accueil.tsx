/** Page d'accueil, organisée comme la soutenance : contexte et question, chiffres clés, public visé,
 *  accès aux vues (démonstration), conclusions (derniers articles), limites, sources. */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { lireArticlesPublies, lireIndicateursSaison } from '../api/donnees'
import type { Article } from '../api/types'
import { formatDateCourte, formatEntier } from '../charts/format'
import { type ChiffresCles, calculerChiffresCles } from './accueil/chiffresCles'

const BASE = import.meta.env.BASE_URL

const VUES = [
  {
    ancre: 'calendrier',
    icone: 'saisons',
    titre: 'Calendrier des épidémies',
    question: 'Quels hivers ont été les plus forts depuis 1984, et à quel moment ?',
    tache: 'Grippe, gastro, varicelle · France et 13 régions',
  },
  {
    ancre: 'comparateur',
    icone: 'tendance',
    titre: 'Comparer deux hivers',
    question: "Où se situe l'hiver en cours par rapport aux autres et à un hiver habituel ?",
    tache: 'Pic, semaine du pic, classement',
  },
  {
    ancre: 'vaccination',
    icone: 'regions',
    titre: 'Vaccination par région',
    question: 'Les régions moins vaccinées ont-elles des hivers grippaux plus forts ?',
    tache: 'Carte + nuage de points · 2016-17 → 2025-26',
  },
  {
    ancre: 'virus-vaccin',
    icone: 'vaccin',
    titre: 'Virus et vaccin',
    question: 'Les hivers dominés par H3N2, ou mal couverts par le vaccin, sont-ils plus forts ?',
    tache: 'Sous-types de virus, souches, efficacité · 2008-09 → 2025-26',
  },
]

const LIMITES = [
  "Les taux d'incidence sont des estimations du réseau Sentinelles (avec un intervalle de confiance), pas des comptages.",
  "Depuis mars 2020, la grippe est estimée à partir de l'indicateur « infection respiratoire aiguë » : les hivers d'avant et d'après se comparent avec prudence.",
  "L'hiver 2020-21 n'a quasiment pas eu de grippe (Covid) : il fausse les comparaisons et l'efficacité du vaccin n'y est pas estimée.",
  "L'efficacité du vaccin est mesurée aux États-Unis (CDC) : c'est une approximation pour la France.",
  'La vaccination par région ne commence qu’en 2016-17 : 13 régions × 10 saisons, un coefficient de corrélation reste fragile.',
  "Une corrélation n'est pas une cause : l'âge de la population, la densité ou le virus en circulation jouent aussi.",
]

// Adresses reprises de docs/donnees.md (les sources réellement téléchargées par le pipeline).
const SOURCES: { nom: string; detail: string; url?: string }[] = [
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

export default function Accueil() {
  const [chiffres, setChiffres] = useState<ChiffresCles | null>(null)
  const [articles, setArticles] = useState<Article[]>([])

  useEffect(() => {
    lireIndicateursSaison()
      .then((indicateurs) => setChiffres(calculerChiffresCles(indicateurs)))
      .catch(() => {
        // Sans données, la page reste lisible sans les chiffres clés.
      })
    lireArticlesPublies().then(setArticles)
  }, [])

  const derniers = [...articles].sort((a, b) => (b.publieLe ?? '').localeCompare(a.publieLe ?? '')).slice(0, 3)

  return (
    <div className="accueil">
      <section className="accueil-entete">
        <img src={`${BASE}logo.svg`} alt="" width={88} height={88} />
        <div>
          <h1>40 ans d'épidémies en France</h1>
          <p className="accroche">Qu'est-ce qui rend un hiver d'épidémie plus ou moins fort en France ?</p>
          <p className="chapeau">
            Chaque hiver, on entend que « la grippe est forte cette année ». Ce site permet de le vérifier : il
            rassemble 40 ans de données hebdomadaires sur la grippe, la gastro-entérite et la varicelle, et les croise
            avec la vaccination, les virus en circulation et le vaccin de chaque saison.
          </p>
          <Link className="bouton-principal" to="/explorer">
            Explorer les données
          </Link>
        </div>
      </section>

      {chiffres && chiffres.record && (
        <section className="chiffres-cles" aria-label="Chiffres clés de la grippe en France">
          <div className="chiffre">
            <span className="valeur">{chiffres.nbHivers}</span>
            <span className="libelle">hivers de grippe mesurés depuis {chiffres.premiereSaison.slice(0, 4)}</span>
          </div>
          <div className="chiffre">
            <span className="valeur">{formatEntier(chiffres.record.pic)}</span>
            <span className="libelle">cas pour 100 000 hab. en une semaine : le record, hiver {chiffres.record.saison}</span>
          </div>
          {chiffres.picMedian !== null && (
            <div className="chiffre">
              <span className="valeur">{formatEntier(chiffres.picMedian)}</span>
              <span className="libelle">cas pour 100 000 hab. au pic d'un hiver « habituel » (médiane)</span>
            </div>
          )}
          {chiffres.enCours && chiffres.enCours.pic !== null && (
            <div className="chiffre">
              <span className="valeur">{formatEntier(chiffres.enCours.pic)}</span>
              <span className="libelle">
                pic provisoire de l'hiver en cours ({chiffres.enCours.saison}),{' '}
                <Link to="/explorer?vue=comparateur">à comparer</Link>
              </span>
            </div>
          )}
        </section>
      )}

      <section>
        <h2>Pour qui ?</h2>
        <div className="deux-colonnes">
          <div>
            <h3>
              <img src={`${BASE}icones/sante.svg`} alt="" width={24} height={24} /> Le grand public et les journalistes
            </h3>
            <p>
              Pour vérifier si un hiver est vraiment fort, le situer parmi les autres et comprendre ce qui l'explique,
              sans compte et sans installer quoi que ce soit.
            </p>
          </div>
          <div>
            <h3>
              <img src={`${BASE}icones/reseau.svg`} alt="" width={24} height={24} /> Les analystes
            </h3>
            <p>
              Depuis un tableau de bord réservé, ils explorent les croisements, enregistrent leurs analyses et rédigent
              les articles publiés sur ce site après validation.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2>Quatre vues pour répondre</h2>
        <div className="cartes-vues">
          {VUES.map((v) => (
            <Link key={v.ancre} className="carte-vue" to={`/explorer?vue=${v.ancre}`}>
              <img src={`${BASE}icones/${v.icone}.svg`} alt="" width={24} height={24} />
              <strong>{v.titre}</strong>
              <span>{v.question}</span>
              <small>{v.tache}</small>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2>Ce que montrent les données</h2>
        {derniers.length > 0 ? (
          <ul className="cartes-articles cartes-articles-accueil">
            {derniers.map((a) => (
              <li key={a.id}>
                <Link to={`/articles/${a.id}`} className="carte-article">
                  <span className="carte-article-titre">{a.titre}</span>
                  {a.chapeau && <span className="carte-article-chapeau">{a.chapeau}</span>}
                  <span className="carte-article-meta">
                    {a.auteurNom}
                    {a.publieLe && ` · ${formatDateCourte(new Date(a.publieLe))}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="chapeau">
            Les articles de conclusion, rédigés à partir des vues et validés avant publication, apparaîtront ici. En
            attendant, <Link to="/explorer">explorez les données</Link>.
          </p>
        )}
        {derniers.length > 0 && (
          <Link to="/articles" className="lien-action lien-tous-articles">
            Tous les articles →
          </Link>
        )}
      </section>

      <section>
        <h2>Limites à garder en tête</h2>
        <ul className="liste-limites">
          {LIMITES.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Sources</h2>
        <ul className="liste-sources">
          {SOURCES.map((s) => (
            <li key={s.nom}>
              {s.url ? (
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.nom}
                </a>
              ) : (
                s.nom
              )}{' '}
              : {s.detail}
            </li>
          ))}
        </ul>
        <p className="note-graphique">
          Données téléchargées et vérifiées par le pipeline du projet ; détail des contrôles dans le dépôt
          (docs/donnees.md). Projet de l'UE Visualisation interactive de données, M2, Université Lyon 1 (2026-2027) :
          Ghiles HACID et Youcef HOUACHE.
        </p>
      </section>
    </div>
  )
}
