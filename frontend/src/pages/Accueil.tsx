/** Page d'accueil, volontairement courte (un écran) : la question, trois chiffres, trois pistes et la synthèse.
 *  Le public, les limites et les sources sont sur la page « Le projet ». */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { lireCroisementsSaisons, lireIndicateursSaison } from '../api/donnees'
import { formatEntier } from '../charts/format'
import { type ChiffresCles, calculerChiffresCles, efficaciteMinimale } from './accueil/chiffresCles'

const BASE = import.meta.env.BASE_URL

const PISTES = [
  {
    ancre: 'calendrier',
    titre: 'L’intensité',
    texte: 'Les hivers les plus forts datent des années 1980-1990. Où se place le dernier ?',
  },
  {
    ancre: 'vaccination',
    titre: 'La vaccination',
    texte: 'Les régions plus vaccinées ont-elles des hivers moins forts ? Le lien est plus faible qu’il n’y paraît.',
  },
  {
    ancre: 'virus-vaccin',
    titre: 'Le virus et le vaccin',
    texte: 'Les plus gros hivers récents sont dominés par H3N2, parfois avec un vaccin mal adapté.',
  },
  {
    ancre: 'facteurs',
    titre: 'La synthèse',
    texte: 'Virus, vaccin, vaccination, moment du pic : aucun ne suffit, pris seul, à expliquer un hiver.',
  },
]

export default function Accueil() {
  const [chiffres, setChiffres] = useState<ChiffresCles | null>(null)
  const [vaccin, setVaccin] = useState<{ saison: string; efficacite: number } | null>(null)

  useEffect(() => {
    lireIndicateursSaison()
      .then((indicateurs) => setChiffres(calculerChiffresCles(indicateurs)))
      .catch(() => {
        // Sans données, la page reste lisible sans les chiffres clés.
      })
    lireCroisementsSaisons()
      .then((lignes) => setVaccin(efficaciteMinimale(lignes)))
      .catch(() => {})
  }, [])

  return (
    <div className="accueil accueil-simple">
      <section className="accueil-entete">
        <img src={`${BASE}logo.svg`} alt="" width={72} height={72} />
        <h1>40 ans d'épidémies en France</h1>
        <p className="accroche">Qu'est-ce qui rend un hiver de grippe plus ou moins fort ?</p>
        <div className="accueil-boutons">
          <Link className="bouton-principal" to="/explorer">
            Explorer les données
          </Link>
          <Link className="bouton-secondaire bouton-grand" to="/articles">
            Lire les articles
          </Link>
        </div>
      </section>

      {chiffres?.record && (
        <section className="chiffres-cles" aria-label="Chiffres clés de la grippe en France">
          <Link className="chiffre" to="/explorer?vue=calendrier">
            <span className="valeur">{formatEntier(chiffres.record.pic)}</span>
            <span className="libelle">
              cas pour 100 000 habitants en une semaine : le record, hiver {chiffres.record.saison}
            </span>
          </Link>
          {chiffres.dernierComplet && (
            <Link
              className="chiffre"
              to={`/explorer?vue=comparateur&a=${chiffres.dernierComplet.saison}&b=${chiffres.record.saison}`}
            >
              <span className="valeur">
                {chiffres.dernierComplet.rang}
                <sup>e</sup> sur {chiffres.dernierComplet.nb}
              </span>
              <span className="libelle">rang de l'hiver {chiffres.dernierComplet.saison}, du plus fort au plus faible</span>
            </Link>
          )}
          {vaccin && (
            <Link className="chiffre" to="/explorer?vue=virus-vaccin">
              <span className="valeur">{vaccin.efficacite} %</span>
              <span className="libelle">
                efficacité du vaccin en {vaccin.saison}, la plus basse depuis 2008 (estimation CDC)
              </span>
            </Link>
          )}
        </section>
      )}

      <section>
        <h2>Trois pistes, une réponse</h2>
        <ul className="pistes">
          {PISTES.map((p) => (
            <li key={p.ancre}>
              <Link to={`/explorer?vue=${p.ancre}`}>
                <strong>{p.titre}</strong>
                <span>{p.texte}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="note-graphique">
          Pour qui, comment et avec quelles limites : <Link to="/projet">le projet</Link>.
        </p>
      </section>
    </div>
  )
}
