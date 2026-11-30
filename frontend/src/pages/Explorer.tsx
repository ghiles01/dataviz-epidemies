/** Visualisations publiques. Pour l'instant : le calendrier des épidémies (maquette 1).
 *  À venir (lot 3) : comparateur de saisons, carte et nuage de la vaccination, virus et vaccin. */
import { useEffect, useMemo, useState } from 'react'
import { lireIncidence, lireZones, MALADIES } from '../api/donnees'
import type { Incidence, Maladie, Zone } from '../api/types'
import { dessinerCalendrier } from '../charts/calendrier'
import { D3Graphique } from '../charts/D3Graphique'
import { formatEntier } from '../charts/format'

const ZONE_PAR_DEFAUT: Zone = { code: 'FR', nom: 'France métropolitaine', niveau: 'pays' }

export default function Explorer() {
  const [maladie, setMaladie] = useState<Maladie>('grippe')
  const [codeZone, setCodeZone] = useState('FR')
  const [zones, setZones] = useState<Zone[]>([ZONE_PAR_DEFAUT])
  const [incidence, setIncidence] = useState<Incidence | null>(null)
  const [erreur, setErreur] = useState<{ maladie: Maladie; message: string } | null>(null)

  useEffect(() => {
    lireZones()
      .then(setZones)
      .catch(() => {
        // On garde la France seule : le calendrier reste utilisable.
      })
  }, [])

  useEffect(() => {
    let actif = true
    lireIncidence(maladie)
      .then((donnees) => actif && setIncidence(donnees))
      .catch((e: unknown) => actif && setErreur({ maladie, message: e instanceof Error ? e.message : String(e) }))
    return () => {
      actif = false
    }
  }, [maladie])

  // Tant que la nouvelle maladie n'est pas chargée, on n'affiche pas l'ancienne.
  const pret = incidence?.maladie === maladie
  const messageErreur = erreur?.maladie === maladie ? erreur.message : null
  const points = useMemo(() => (pret ? incidence.zones[codeZone] ?? [] : []), [pret, incidence, codeZone])
  const zone = zones.find((z) => z.code === codeZone) ?? ZONE_PAR_DEFAUT
  const nbSaisons = useMemo(() => new Set(points.map((p) => p.saison)).size, [points])

  return (
    <section>
      <h1>Calendrier des épidémies</h1>
      <p className="chapeau">
        Chaque ligne est un hiver, chaque case une semaine. Plus la case est foncée, plus il y a de malades.
      </p>

      <div className="controles">
        <div className="segments" role="group" aria-label="Maladie">
          {MALADIES.map((m) => (
            <button
              key={m.code}
              type="button"
              aria-pressed={m.code === maladie}
              className={m.code === maladie ? 'actif' : ''}
              onClick={() => setMaladie(m.code)}
            >
              {m.nom}
            </button>
          ))}
        </div>
        <label className="selecteur">
          <span className="visuellement-cache">Zone</span>
          <select value={codeZone} onChange={(e) => setCodeZone(e.target.value)}>
            {zones.map((z) => (
              <option key={z.code} value={z.code}>
                {z.code === 'FR' ? 'France entière' : z.nom}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="carte-graphique">
        {messageErreur && <p className="erreur">Impossible de charger les données : {messageErreur}</p>}
        {!messageErreur && !pret && <p className="chargement">Chargement des données…</p>}
        {pret && points.length === 0 && <p className="chargement">Pas de donnée pour cette zone.</p>}
        {pret && points.length > 0 && (
          <D3Graphique
            dessiner={(div) => dessinerCalendrier(div, points, { maladie, nomZone: zone.nom })}
            dependances={[points, maladie, zone.nom]}
          />
        )}
        {pret && points.length > 0 && (
          <p className="note-graphique">
            {formatEntier(points.length)} semaines, {nbSaisons} saisons ({points[0].saison} →{' '}
            {points[points.length - 1].saison}, saison en cours incomplète). Cases grises : semaines sans donnée.
            {maladie === 'grippe' &&
              " Depuis mars 2020, la grippe est estimée à partir de l'indicateur « infection respiratoire aiguë » : comparer avec prudence."}
            <br />
            Source : réseau Sentinelles (Inserm, Sorbonne Université), taux d'incidence estimés pour 100 000 habitants.
          </p>
        )}
      </div>
    </section>
  )
}
