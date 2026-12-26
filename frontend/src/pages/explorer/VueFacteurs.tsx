/** Vue de synthèse : répond à la question centrale en mettant la force des hivers face à quatre facteurs. */
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EnregistrerAnalyse from '../../analyses/EnregistrerAnalyse'
import { lireCroisementsSaisons, lireIndicateursSaison } from '../../api/donnees'
import { D3Graphique } from '../../charts/D3Graphique'
import { momentDuRang } from '../../charts/comparateurSaisons'
import { dessinerFacteurs, type HiverFacteurs, MESURES, type MesureForce, preparerFacteurs } from '../../charts/facteurs'
import ARetenir from './ARetenir'
import CopierLien from './CopierLien'
import DonneesGraphique from './DonneesGraphique'
import { resumeFacteurs } from './resumes'

export default function VueFacteurs() {
  const [parametres] = useSearchParams()
  const [mesure, setMesure] = useState<MesureForce>(() => (parametres.get('mesure') === 'cumul' ? 'cumul' : 'pic'))
  const [hivers, setHivers] = useState<HiverFacteurs[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([lireCroisementsSaisons(), lireIndicateursSaison()])
      .then(([lignes, indicateurs]) => setHivers(preparerFacteurs(lignes, indicateurs)))
      .catch((e: unknown) => setErreur(e instanceof Error ? e.message : String(e)))
  }, [])
  const resume = useMemo(() => (hivers ? resumeFacteurs(hivers, mesure) : null), [hivers, mesure])

  return (
    <section id="facteurs" className="section-vue">
      <h2>Alors, qu'est-ce qui rend un hiver plus fort ?</h2>
      <p className="chapeau">
        Chaque point est un hiver, placé selon sa force (en hauteur) et selon un facteur. Si un facteur expliquait tout,
        les points formeraient une ligne. Survoler un hiver pour le retrouver dans les quatre graphiques.
      </p>
      {resume && <ARetenir>{resume}</ARetenir>}
      {erreur && <p className="erreur">Impossible de charger les données : {erreur}</p>}
      {!erreur && !hivers && <p className="chargement">Chargement des données…</p>}
      {hivers && (
        <>
          <div className="controles">
            <div className="segments" role="group" aria-label="Mesure de la force de l'hiver">
              {(Object.keys(MESURES) as MesureForce[]).map((m) => (
                <button key={m} type="button" aria-pressed={m === mesure} className={m === mesure ? 'actif' : ''} onClick={() => setMesure(m)}>
                  {MESURES[m].nom}
                </button>
              ))}
            </div>
            <CopierLien vue="facteurs" reglages={{ mesure }} />
          </div>
          <div className="carte-graphique">
            <p className="titre-axe">{MESURES[mesure].axe}</p>
            <D3Graphique dessiner={(div) => dessinerFacteurs(div, hivers, { mesure })} dependances={[hivers, mesure]} />
            <p className="note-graphique">
              Grippe, France, hivers complets depuis 2008-09. Le coefficient r va de −1 à 1 ; proche de 0, les points ne
              s'alignent pas. L'hiver 2020-21, presque sans grippe pendant le Covid, est montré mais exclu des calculs.
              Le total est plus élevé depuis mars 2020, car la grippe est estimée autrement. Une corrélation ne prouve pas une cause, et une absence
              de corrélation sur si peu d'hivers ne prouve pas non plus une absence d'effet : cela ne dit rien de la
              protection apportée par le vaccin à une personne.
              <br />
              Sources : réseau Sentinelles, OMS FluNet, Santé publique France, CDC.
            </p>
          </div>
          <DonneesGraphique
            fichier="facteurs-hivers"
            colonnes={['Hiver', 'Pic', 'Total', 'Virus dominant', 'Efficacité du vaccin (%)', 'Couverture 65 ans et + (%)', 'Moment du pic']}
            lignes={hivers.map((h) => [h.saison, h.pic, h.cumul, h.virus, h.efficacite, h.couverture, h.rangPic === null ? null : momentDuRang(h.rangPic)])}
          />
          <EnregistrerAnalyse typeGraphique="facteurs" config={{ mesure }} titre={`Quatre facteurs, ${MESURES[mesure].nom.toLowerCase()}`} />
        </>
      )}
    </section>
  )
}
