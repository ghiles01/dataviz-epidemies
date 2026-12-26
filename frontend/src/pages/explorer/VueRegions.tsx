/** Vue « Régions » : quelles régions sont touchées en premier, lesquelles le sont le plus, hiver après hiver. */
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EnregistrerAnalyse from '../../analyses/EnregistrerAnalyse'
import { lireIncidence, lireIndicateursSaison, lireZones, MALADIES } from '../../api/donnees'
import type { Incidence, IndicateurSaison, Maladie, Zone } from '../../api/types'
import { D3Graphique } from '../../charts/D3Graphique'
import { dessinerRegions, MESURES_REGIONS, type MesureRegion, preparerRegions } from '../../charts/regions'
import ARetenir from './ARetenir'
import CopierLien from './CopierLien'
import DonneesGraphique from './DonneesGraphique'
import { resumeRegions } from './resumes'

export default function VueRegions() {
  const [parametres] = useSearchParams()
  const [mesure, setMesure] = useState<MesureRegion>(() => (parametres.get('mesureRegion') === 'niveau' ? 'niveau' : 'avance'))
  const [maladie, setMaladie] = useState<Maladie>(() => MALADIES.find((m) => m.code === parametres.get('maladieRegion'))?.code ?? 'grippe')
  const [incidence, setIncidence] = useState<Incidence | null>(null)
  const [contexte, setContexte] = useState<{ zones: Zone[]; indicateurs: IndicateurSaison[] } | null>(null)
  const [erreur, setErreur] = useState(false)
  useEffect(() => {
    Promise.all([lireZones(), lireIndicateursSaison()])
      .then(([zones, indicateurs]) => setContexte({ zones, indicateurs }))
      .catch(() => setErreur(true))
  }, [])
  useEffect(() => {
    let actif = true
    lireIncidence(maladie).then((i) => actif && setIncidence(i)).catch(() => actif && setErreur(true))
    return () => {
      actif = false
    }
  }, [maladie])
  const lignes = useMemo(() => {
    if (!contexte || incidence?.maladie !== maladie) return []
    const completes = new Set(contexte.indicateurs.filter((i) => i.maladie === maladie && i.zone === 'FR' && i.complete).map((i) => i.saison))
    return preparerRegions(incidence, new Map(contexte.zones.map((z) => [z.code, z.nom])), mesure, completes)
  }, [contexte, incidence, maladie, mesure])
  const resume = resumeRegions(lignes, mesure)

  return (
    <section id="regions" className="section-vue">
      <h2>Quelles régions en premier, lesquelles le plus ?</h2>
      <p className="chapeau">Un point par hiver depuis 2007-08, un trait pour la médiane de la région. Survoler un point suit le même hiver partout.</p>
      {resume && <ARetenir>{resume}</ARetenir>}
      {erreur && <p className="erreur">Impossible de charger les données.</p>}
      <div className="controles">
        <div className="segments" role="group" aria-label="Mesure">
          {(Object.keys(MESURES_REGIONS) as MesureRegion[]).map((m) => (
            <button key={m} type="button" aria-pressed={m === mesure} className={m === mesure ? 'actif' : ''} onClick={() => setMesure(m)}>
              {MESURES_REGIONS[m]}
            </button>
          ))}
        </div>
        <label className="selecteur">
          <span className="visuellement-cache">Maladie des régions</span>
          <select value={maladie} onChange={(e) => setMaladie(e.target.value as Maladie)}>
            {MALADIES.map((m) => (
              <option key={m.code} value={m.code}>
                {m.nom}
              </option>
            ))}
          </select>
        </label>
        <CopierLien vue="regions" reglages={{ mesureRegion: mesure, maladieRegion: maladie }} />
      </div>
      {lignes.length === 0 && !erreur && <p className="chargement">Chargement des données…</p>}
      {lignes.length > 0 && (
        <>
          <div className="carte-graphique">
            <D3Graphique dessiner={(div) => dessinerRegions(div, lignes, { mesure })} dependances={[lignes, mesure]} />
            <p className="note-graphique">
              {mesure === 'avance'
                ? "Moment de l'épidémie : date où la moitié des cas entre fin octobre et fin mai est atteinte, comparée à la région médiane du même hiver."
                : 'Total de la saison, comparé à la région médiane du même hiver (100 %).'}{' '}
              Hiver 2020-21 exclu. Les chiffres régionaux reposent sur peu de médecins par région : un écart isolé ne veut rien
              dire, un écart qui se répète chaque hiver est plus solide.
              <br />
              Source : réseau Sentinelles (Inserm, Sorbonne Université).
            </p>
          </div>
          <DonneesGraphique
            fichier={`regions-${maladie}-${mesure}`}
            colonnes={['Région', 'Hiver', mesure === 'avance' ? 'Écart (jours)' : 'Rapport à la région médiane']}
            lignes={lignes.flatMap((l) => l.hivers.map((h) => [l.nom, h.saison, Math.round(h.valeur * 100) / 100]))}
          />
          <EnregistrerAnalyse typeGraphique="regions" config={{ maladie, mesure }} titre={`${MESURES_REGIONS[mesure]}, ${maladie}`} />
        </>
      )}
    </section>
  )
}
