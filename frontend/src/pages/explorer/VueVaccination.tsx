/** Vue « Vaccination et force de l'hiver, région par région » (maquette 3, tâche T2) :
 *  carte des régions + nuage couverture ↔ pic de grippe, avec curseur de saison et survol lié. */
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EnregistrerAnalyse from '../../analyses/EnregistrerAnalyse'
import { lireContoursRegions, lireVaccinationRegions } from '../../api/donnees'
import type { ContoursRegions, VaccinationRegion } from '../../api/types'
import { dessinerCarte } from '../../charts/carteRegions'
import { D3Graphique } from '../../charts/D3Graphique'
import { INDICATEURS_COUVERTURE, type IndicateurCouverture, dessinerNuage } from '../../charts/nuageCroisement'
import { creerLienSurvol } from '../../charts/survolLie'
import ARetenir from './ARetenir'
import CopierLien from './CopierLien'
import DonneesGraphique from './DonneesGraphique'
import { resumeVaccination } from './resumes'

export default function VueVaccination() {
  const [lignes, setLignes] = useState<VaccinationRegion[] | null>(null)
  const [contours, setContours] = useState<ContoursRegions | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  // Réglages repris du lien (#/explorer?vue=vaccination&saison=2022-23&pop=couv65plus).
  const [parametres] = useSearchParams()
  const [indicateur, setIndicateur] = useState<IndicateurCouverture>(() => {
    const p = parametres.get('pop')
    return p && p in INDICATEURS_COUVERTURE ? (p as IndicateurCouverture) : 'couv65plus'
  })
  const [choixSaison, setChoixSaison] = useState<string | null>(() => parametres.get('saison'))
  // Un seul lien de survol pour la carte et le nuage, gardé d'un rendu à l'autre.
  const lien = useMemo(() => creerLienSurvol(), [])

  useEffect(() => {
    Promise.all([lireVaccinationRegions(), lireContoursRegions()])
      .then(([v, c]) => {
        setLignes(v)
        setContours(c)
      })
      .catch((e: unknown) => setErreur(e instanceof Error ? e.message : String(e)))
  }, [])

  const saisons = useMemo(() => [...new Set((lignes ?? []).map((l) => l.saison))].sort(), [lignes])
  const saison = choixSaison && saisons.includes(choixSaison) ? choixSaison : saisons[saisons.length - 1] ?? ''
  const nomsRegions = useMemo(
    () => new Map((contours?.features ?? []).map((f) => [f.properties.code, f.properties.nom])),
    [contours],
  )
  const libelle = INDICATEURS_COUVERTURE[indicateur]
  const resume = useMemo(() => (lignes ? resumeVaccination(lignes, indicateur) : null), [lignes, indicateur])

  return (
    <section id="vaccination" className="section-vue">
      <h2>Vaccination et force de l'hiver, région par région</h2>
      <p className="chapeau">
        Couverture vaccinale contre la grippe (Santé publique France) et pic de grippe de la même saison (réseau
        Sentinelles). Les régions moins vaccinées ont-elles des hivers plus forts ?
      </p>
      {resume && <ARetenir>{resume}</ARetenir>}

      {erreur && <p className="erreur">Impossible de charger les données : {erreur}</p>}
      {!erreur && (!lignes || !contours) && <p className="chargement">Chargement des données…</p>}
      {lignes && contours && saisons.length > 0 && (
        <>
          <div className="controles">
            <label className="curseur-saison">
              <span>Saison</span>
              <input
                type="range"
                min={0}
                max={saisons.length - 1}
                step={1}
                value={saisons.indexOf(saison)}
                onChange={(e) => setChoixSaison(saisons[Number(e.target.value)])}
                aria-valuetext={saison}
              />
              <strong>{saison}</strong>
            </label>
            <label className="selecteur">
              <span className="visuellement-cache">Population</span>
              <select value={indicateur} onChange={(e) => setIndicateur(e.target.value as IndicateurCouverture)}>
                {(Object.keys(INDICATEURS_COUVERTURE) as IndicateurCouverture[]).map((cle) => (
                  <option key={cle} value={cle}>
                    {INDICATEURS_COUVERTURE[cle].libelleCourt}
                  </option>
                ))}
              </select>
            </label>
            <CopierLien vue="vaccination" reglages={{ saison, pop: indicateur }} />
          </div>

          <div className="deux-vues">
            <div className="carte-graphique">
              <h3 className="titre-graphique">
                {libelle.libelle}, {saison}
              </h3>
              <D3Graphique
                dessiner={(div) => dessinerCarte(div, contours, lignes, { indicateur, saison, lien })}
                dependances={[contours, lignes, indicateur, saison, lien]}
              />
            </div>
            <div className="carte-graphique">
              <h3 className="titre-graphique">Couverture ↔ pic de grippe</h3>
              <D3Graphique
                dessiner={(div) => dessinerNuage(div, lignes, { indicateur, saison, nomsRegions, lien })}
                dependances={[lignes, indicateur, saison, nomsRegions, lien]}
              />
            </div>
          </div>
          <p className="note-graphique">
            Survoler une région sur la carte allume son point dans le nuage, et inversement. Points gris : les 13
            régions pour toutes les saisons de {saisons[0]} à {saisons[saisons.length - 1]}.
            {saison === '2020-21' && " Hiver 2020-21 : quasiment pas de grippe (Covid), la corrélation n'a pas de sens."}{' '}
            Un coefficient calculé sur 13 régions est fragile, et une corrélation ne prouve pas une cause : d'autres
            facteurs (âge de la population, densité, virus en circulation) jouent aussi. Depuis mars 2020, la grippe
            est estimée via l'indicateur « infection respiratoire aiguë ».
            <br />
            Sources : Santé publique France (couverture vaccinale par région), réseau Sentinelles (Inserm, Sorbonne
            Université) ; contours des régions d'après france-geojson.
          </p>
          <DonneesGraphique
            fichier={`vaccination-${saison}`}
            colonnes={['Région', 'Hiver', 'Couverture 65 ans et + (%)', 'Couverture < 65 ans à risque (%)', 'Pic de grippe']}
            lignes={lignes
              .filter((l) => l.saison === saison)
              .map((l) => [nomsRegions.get(l.zone) ?? l.zone, l.saison, l.couv65plus, l.couvMoins65Risque, l.grippeTaux100kPic])}
          />
          <EnregistrerAnalyse
            typeGraphique="nuage_croisement"
            config={{ indicateur, saison }}
            titre={`Vaccination ↔ pic, ${saison}`}
          />
        </>
      )}
    </section>
  )
}
