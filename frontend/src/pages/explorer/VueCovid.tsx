/** Vue « Avant et après le Covid » : le total de chaque saison face à la période 2010-11 → 2018-19. */
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EnregistrerAnalyse from '../../analyses/EnregistrerAnalyse'
import { lireIndicateursSaison, MALADIES } from '../../api/donnees'
import type { IndicateurSaison, Maladie } from '../../api/types'
import { D3Graphique } from '../../charts/D3Graphique'
import { dessinerTotaux, preparerTotaux } from '../../charts/totaux'
import ARetenir from './ARetenir'
import CopierLien from './CopierLien'
import DonneesGraphique from './DonneesGraphique'
import { resumeCovid } from './resumes'

export default function VueCovid() {
  const [parametres] = useSearchParams()
  const [maladie, setMaladie] = useState<Maladie>(() => MALADIES.find((m) => m.code === parametres.get('covid'))?.code ?? 'gastro')
  const [indicateurs, setIndicateurs] = useState<IndicateurSaison[]>([])
  const [erreur, setErreur] = useState(false)
  useEffect(() => {
    lireIndicateursSaison().then(setIndicateurs).catch(() => setErreur(true))
  }, [])
  const totaux = useMemo(() => preparerTotaux(indicateurs, maladie, 'FR'), [indicateurs, maladie])
  const nom = MALADIES.find((m) => m.code === maladie)?.nom ?? maladie
  const resume = resumeCovid(totaux, maladie)

  return (
    <section id="covid" className="section-vue">
      <h2>Le Covid a-t-il changé les autres épidémies ?</h2>
      <p className="chapeau">Chaque barre est le total d'une saison en France. La bande bleue montre les saisons d'avant le Covid.</p>
      {resume && <ARetenir>{resume}</ARetenir>}
      {erreur && <p className="erreur">Impossible de charger les données.</p>}
      {totaux.length > 0 && (
        <>
          <div className="controles">
            <div className="segments" role="group" aria-label="Maladie">
              {MALADIES.map((m) => (
                <button key={m.code} type="button" aria-pressed={m.code === maladie} className={m.code === maladie ? 'actif' : ''} onClick={() => setMaladie(m.code)}>
                  {m.nom}
                </button>
              ))}
            </div>
            <CopierLien vue="covid" reglages={{ covid: maladie }} />
          </div>
          <div className="carte-graphique">
            <D3Graphique dessiner={(div) => dessinerTotaux(div, totaux)} dependances={[totaux]} />
            <p className="note-graphique">
              Total : somme des taux hebdomadaires pour 100 000 habitants. Ces chiffres comptent les consultations chez le
              médecin généraliste, pas tous les malades : une baisse peut venir de moins de malades ou de malades qui
              consultent moins.{maladie === 'grippe' && ' Pour la grippe, la méthode d’estimation a aussi changé en mars 2020.'}
              <br />
              Source : réseau Sentinelles (Inserm, Sorbonne Université).
            </p>
          </div>
          <DonneesGraphique fichier={`totaux-${maladie}`} colonnes={['Saison', 'Total', 'Pic']} lignes={totaux.map((t) => [t.saison, t.total, t.pic])} />
          <EnregistrerAnalyse typeGraphique="totaux" config={{ maladie, zone: 'FR', nomZone: 'France métropolitaine' }} titre={`${nom} avant et après le Covid`} />
        </>
      )}
    </section>
  )
}
