/** Page « Le projet » : pour qui, quelles tâches, pourquoi ces graphiques, comment le site fonctionne,
 *  limites, perspectives et sources. Elle sert aussi de fil pour la soutenance (démonstration sans diapositives). */
import { Link } from 'react-router-dom'
import { CHOIX, ETAPES_ARCHITECTURE, LIMITES, PERSPECTIVES, SOURCES, TACHES } from './projet/contenu'

const BASE = import.meta.env.BASE_URL

export default function Projet() {
  return (
    <div className="projet">
      <h1>Le projet</h1>
      <p className="chapeau">
        Chaque hiver, on entend que « la grippe est forte cette année ». Ce site rassemble 40 ans de données
        hebdomadaires pour répondre à une question : qu'est-ce qui rend un hiver d'épidémie plus ou moins fort en France ?
      </p>

      <section>
        <h2>Pour qui</h2>
        <div className="deux-colonnes">
          <div>
            <h3>
              <img src={`${BASE}icones/sante.svg`} alt="" width={24} height={24} /> Le grand public et les journalistes
            </h3>
            <p>Vérifier si un hiver est vraiment fort, le situer parmi les autres et comprendre ce qui l'explique, sans compte.</p>
          </div>
          <div>
            <h3>
              <img src={`${BASE}icones/reseau.svg`} alt="" width={24} height={24} /> Les analystes
            </h3>
            <p>
              Depuis un tableau de bord réservé, enregistrer des analyses et rédiger des articles, publiés après
              validation par un administrateur.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2>Trois tâches</h2>
        <ol className="liste-taches">
          {TACHES.map((t) => (
            <li key={t.code}>
              <strong>{t.titre}.</strong> {t.question} <span className="taches-vues">{t.vues}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>Pourquoi ces graphiques</h2>
        <div className="choix-graphiques">
          {CHOIX.map((c) => (
            <Link key={c.vue} to={`/explorer?vue=${c.vue}`} className="choix-graphique">
              <strong>{c.titre}</strong>
              <span>{c.pourquoi}</span>
              <small>Écarté : {c.ecarte}</small>
            </Link>
          ))}
        </div>
        <p className="note-graphique">
          Règles communes : une vue par tâche, jamais deux axes Y, une seule teinte pour l'intensité, une couleur suit
          toujours le même objet, info-bulle au survol et légende toujours présente.
        </p>
      </section>

      <section>
        <h2>Comment le site fonctionne</h2>
        <ol className="chaine">
          {ETAPES_ARCHITECTURE.map((e) => (
            <li key={e.titre}>
              <strong>{e.titre}</strong>
              <span>{e.detail}</span>
            </li>
          ))}
        </ol>
        <p className="note-graphique">
          Les données se mettent à jour seules chaque lundi. Les comptes (lecteur, analyste, administrateur) sont gérés par
          l'API avec des jetons JWT. Code source :{' '}
          <a href="https://github.com/ghiles01/dataviz-epidemies" target="_blank" rel="noreferrer">
            github.com/ghiles01/dataviz-epidemies
          </a>
          .
        </p>
      </section>

      <section>
        <h2>Limites</h2>
        <ul className="liste-limites">
          {LIMITES.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Et après</h2>
        <ul className="liste-limites">
          {PERSPECTIVES.map((p) => (
            <li key={p}>{p}</li>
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
          Projet de l'UE Visualisation interactive de données, M2, Université Lyon 1 (2026-2027) : Ghiles HACID et Youcef
          HOUACHE.
        </p>
      </section>
    </div>
  )
}
