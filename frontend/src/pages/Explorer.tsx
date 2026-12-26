/** Visualisations publiques, liées entre elles : calendrier des épidémies (maquette 1), comparateur
 *  de saisons (maquette 2), vaccination par région (maquette 3), virus et vaccin (maquette 4) et synthèse.
 *  Un clic sur une ligne du calendrier ouvre la saison dans le comparateur. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EnregistrerAnalyse from '../analyses/EnregistrerAnalyse'
import { lireIncidence, lireIndicateursSaison, lireZones, MALADIES } from '../api/donnees'
import type { Incidence, IndicateurSaison, Maladie, Zone } from '../api/types'
import { dessinerCalendrier } from '../charts/calendrier'
import {
  COULEUR_A,
  COULEUR_B,
  dessinerComparateur,
  ficheSaison,
  momentDuRang,
  ordinal,
  PREMIERE_SAISON_GRISE,
} from '../charts/comparateurSaisons'
import { D3Graphique } from '../charts/D3Graphique'
import { formatEntier } from '../charts/format'
import ARetenir from './explorer/ARetenir'
import CopierLien from './explorer/CopierLien'
import { resumeCalendrier, resumeComparateur } from './explorer/resumes'
import DonneesGraphique from './explorer/DonneesGraphique'
import NavigationVues from './explorer/NavigationVues'
import VueCovid from './explorer/VueCovid'
import VueRegions from './explorer/VueRegions'
import VueFacteurs from './explorer/VueFacteurs'
import VueVaccination from './explorer/VueVaccination'
import VueVirusVaccin from './explorer/VueVirusVaccin'

const ZONE_PAR_DEFAUT: Zone = { code: 'FR', nom: 'France métropolitaine', niveau: 'pays' }
const SOURCE = "Source : réseau Sentinelles (Inserm, Sorbonne Université), taux d'incidence estimés pour 100 000 habitants."
const NOTE_RUPTURE =
  "Depuis mars 2020, la grippe est estimée à partir de l'indicateur « infection respiratoire aiguë » : comparer avec prudence."

interface ChoixProps {
  maladie: Maladie
  codeZone: string
  zones: Zone[]
  surMaladie: (m: Maladie) => void
  surZone: (code: string) => void
}

/** Choix de la maladie et de la zone, partagé par les vues (les deux restent synchronisées). */
function ChoixMaladieZone({ maladie, codeZone, zones, surMaladie, surZone }: ChoixProps) {
  return (
    <>
      <div className="segments" role="group" aria-label="Maladie">
        {MALADIES.map((m) => (
          <button
            key={m.code}
            type="button"
            aria-pressed={m.code === maladie}
            className={m.code === maladie ? 'actif' : ''}
            onClick={() => surMaladie(m.code)}
          >
            {m.nom}
          </button>
        ))}
      </div>
      <label className="selecteur">
        <span className="visuellement-cache">Zone</span>
        <select value={codeZone} onChange={(e) => surZone(e.target.value)}>
          {zones.map((z) => (
            <option key={z.code} value={z.code}>
              {z.code === 'FR' ? 'France entière' : z.nom}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}

export default function Explorer() {
  // Lien direct vers une vue et ses réglages depuis l'accueil ou un lien copié :
  // #/explorer?vue=comparateur&maladie=grippe&zone=FR&a=2014-15&b=2025-26
  const [parametres] = useSearchParams()
  const vueDemandee = parametres.get('vue')
  const [maladie, setMaladie] = useState<Maladie>(() => {
    const m = parametres.get('maladie')
    return MALADIES.some((x) => x.code === m) ? (m as Maladie) : 'grippe'
  })
  const [codeZone, setCodeZone] = useState(() => parametres.get('zone') ?? 'FR')
  const [zones, setZones] = useState<Zone[]>([ZONE_PAR_DEFAUT])
  const [incidence, setIncidence] = useState<Incidence | null>(null)
  const [indicateurs, setIndicateurs] = useState<IndicateurSaison[]>([])
  const [erreur, setErreur] = useState<{ maladie: Maladie; message: string } | null>(null)
  // Saisons choisies par l'utilisateur (null = choix par défaut : saison la plus récente et la précédente).
  const [choixA, setChoixA] = useState<string | null>(() => parametres.get('a'))
  const [choixB, setChoixB] = useState<string | null>(() => parametres.get('b'))
  const refComparateur = useRef<HTMLElement>(null)

  useEffect(() => {
    lireZones()
      .then(setZones)
      .catch(() => {
        // On garde la France seule : les vues restent utilisables.
      })
    lireIndicateursSaison()
      .then(setIndicateurs)
      .catch(() => {
        // Sans indicateurs, la fiche du comparateur n'affiche pas le classement.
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

  // Défile jusqu'à la vue demandée une fois le calendrier dessiné (la page a alors sa hauteur définitive).
  useEffect(() => {
    if (!vueDemandee || !pret) return
    const minuteur = window.setTimeout(() => {
      document.getElementById(vueDemandee)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 300)
    return () => window.clearTimeout(minuteur)
  }, [vueDemandee, pret])
  const messageErreur = erreur?.maladie === maladie ? erreur.message : null
  const points = useMemo(() => (pret ? incidence.zones[codeZone] ?? [] : []), [pret, incidence, codeZone])
  const zone = zones.find((z) => z.code === codeZone) ?? ZONE_PAR_DEFAUT
  const saisons = useMemo(() => [...new Set(points.map((p) => p.saison))].sort(), [points])

  // Un choix qui n'existe pas pour cette maladie ou cette zone retombe sur le défaut.
  const derniere = saisons[saisons.length - 1] ?? ''
  const saisonA = choixA && saisons.includes(choixA) ? choixA : derniere
  const defautB = saisons[saisons.length - 2] ?? derniere
  const saisonB = choixB && saisons.includes(choixB) && choixB !== saisonA ? choixB : saisonA === defautB ? derniere : defautB

  const fiches = useMemo(
    () => [saisonA, saisonB].map((s) => ficheSaison(indicateurs, maladie, codeZone, s)),
    [indicateurs, maladie, codeZone, saisonA, saisonB],
  )
  const saisonsMarquees = useMemo(
    () => [
      { saison: saisonA, couleur: COULEUR_A },
      { saison: saisonB, couleur: COULEUR_B },
    ],
    [saisonA, saisonB],
  )

  function ouvrirDansComparateur(saison: string) {
    setChoixA(saison)
    refComparateur.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const choix = (
    <ChoixMaladieZone maladie={maladie} codeZone={codeZone} zones={zones} surMaladie={setMaladie} surZone={setCodeZone} />
  )
  const etat = messageErreur ? (
    <p className="erreur">Impossible de charger les données : {messageErreur}</p>
  ) : !pret ? (
    <p className="chargement">Chargement des données…</p>
  ) : points.length === 0 ? (
    <p className="chargement">Pas de donnée pour cette zone.</p>
  ) : null
  const resumeCal = useMemo(() => resumeCalendrier(indicateurs, maladie, codeZone), [indicateurs, maladie, codeZone])
  const resumeComp = !etat ? resumeComparateur(fiches) : null
  const nomMaladie = MALADIES.find((m) => m.code === maladie)?.nom ?? maladie
  const rupture = maladie === 'grippe' && (saisonA >= '2019-20' || saisonB >= '2019-20')

  return (
    <>
      <NavigationVues />
      <section id="calendrier" className="ancre-vue">
        <h1>Calendrier des épidémies</h1>
        <p className="chapeau">
          Chaque ligne est un hiver, chaque case une semaine. Plus la case est foncée, plus il y a de malades. Cliquer
          sur une ligne l'ouvre dans le comparateur.
        </p>
        {resumeCal && <ARetenir>{resumeCal}</ARetenir>}
        <div className="controles">
          {choix}
          <CopierLien vue="calendrier" reglages={{ maladie, zone: codeZone }} />
        </div>
        <div className="carte-graphique">
          {etat}
          {!etat && (
            <D3Graphique
              dessiner={(div) =>
                dessinerCalendrier(div, points, {
                  maladie,
                  nomZone: zone.nom,
                  auClicSaison: ouvrirDansComparateur,
                  saisonsMarquees,
                })
              }
              dependances={[points, maladie, zone.nom, saisonsMarquees]}
            />
          )}
          {!etat && (
            <p className="note-graphique">
              {formatEntier(points.length)} semaines, {saisons.length} saisons ({saisons[0]} → {derniere}, saison en
              cours incomplète). Cases grises : semaines sans donnée.
              {maladie === 'grippe' && ` ${NOTE_RUPTURE}`}
              <br />
              {SOURCE}
            </p>
          )}
        </div>
        {!etat && (
          <DonneesGraphique
            fichier={`saisons-${maladie}-${codeZone}`}
            colonnes={['Hiver', 'Pic', 'Moment du pic', 'Total de la saison', 'Saison complète']}
            lignes={indicateurs
              .filter((i) => i.maladie === maladie && i.zone === codeZone)
              .map((i) => [i.saison, i.taux100kPic, i.rangPic === null ? null : momentDuRang(i.rangPic), i.cumul100k, i.complete ? 'oui' : 'non'])}
          />
        )}
        {!etat && (
          <EnregistrerAnalyse
            typeGraphique="calendrier"
            config={{ maladie, zone: codeZone, nomZone: zone.nom }}
            titre={`Calendrier ${nomMaladie.toLowerCase()}, ${codeZone === 'FR' ? 'France' : zone.nom}`}
          />
        )}
      </section>

      <section id="comparateur" ref={refComparateur} className="section-vue">
        <h2>Comparer deux hivers</h2>
        <p className="chapeau">
          {nomMaladie}, {codeZone === 'FR' ? 'France entière' : zone.nom}. Les autres hivers depuis{' '}
          {PREMIERE_SAISON_GRISE} restent en gris pour situer les deux saisons choisies ; cliquer sur une courbe grise
          pour la comparer.
        </p>
        {resumeComp && <ARetenir>{resumeComp}</ARetenir>}
        <div className="controles">
          <label className="selecteur">
            <span className="visuellement-cache">Saison A</span>
            <select value={saisonA} onChange={(e) => setChoixA(e.target.value)}>
              {[...saisons].reverse().map((s) => (
                <option key={s} value={s}>
                  Saison A : {s}
                </option>
              ))}
            </select>
          </label>
          <label className="selecteur">
            <span className="visuellement-cache">Saison B</span>
            <select value={saisonB} onChange={(e) => setChoixB(e.target.value)}>
              {[...saisons].reverse().filter((s) => s !== saisonA).map((s) => (
                <option key={s} value={s}>
                  Comparer avec : {s}
                </option>
              ))}
            </select>
          </label>
          {choix}
          <CopierLien vue="comparateur" reglages={{ maladie, zone: codeZone, a: saisonA, b: saisonB }} />
        </div>

        <div className="vue-avec-fiche">
          <div className="carte-graphique">
            {etat}
            {!etat && (
              <D3Graphique
                dessiner={(div) => dessinerComparateur(div, points, { maladie, saisonA, saisonB, auChoixComparaison: setChoixB })}
                dependances={[points, maladie, saisonA, saisonB]}
              />
            )}
            {!etat && (
              <p className="note-graphique">
                Courbes alignées sur la semaine de la saison (semaine 1 = semaine 35, fin août). Médiane : hivers 2000-01
                à 2019-20. Un hiver peut avoir un pic modéré mais durer longtemps : d'où les deux classements.
                {rupture && ` ${NOTE_RUPTURE}`}
                <br />
                {SOURCE}
              </p>
            )}
          </div>

          <div className="fiches">
            {!etat &&
              fiches.map((f, i) => (
                <div key={f.saison} className="fiche">
                  <div className="fiche-saison">
                    <span className="pastille" style={{ background: i === 0 ? COULEUR_A : COULEUR_B }} />
                    Hiver {f.saison}
                  </div>
                  {f.pic === null ? (
                    <p>Pas de donnée.</p>
                  ) : (
                    <>
                      <div className="fiche-valeur">{formatEntier(f.pic)}</div>
                      <p className="fiche-detail">
                        cas pour 100 000 hab. au pic
                        {f.rangPic !== null && `, semaine ${f.rangPic + 1} de la saison (${momentDuRang(f.rangPic)})`}
                      </p>
                      {f.classement !== null && f.nbSaisonsCompletes > 0 && (
                        <p className="fiche-classement">
                          {f.complete ? (
                            <>
                              <strong>{ordinal(f.classement)}</strong> sur {f.nbSaisonsCompletes} hivers par le pic
                              {f.classementCumul !== null && (
                                <>
                                  , <strong>{ordinal(f.classementCumul)}</strong> par le total de la saison
                                </>
                              )}
                            </>
                          ) : (
                            <>
                              Saison {f.saison === derniere ? 'en cours' : 'incomplète'}, hors classement : son pic
                              {f.saison === derniere ? ' provisoire' : ''} serait{' '}
                              <strong>{ordinal(f.classement)}</strong> sur {f.nbSaisonsCompletes + 1}
                            </>
                          )}
                        </p>
                      )}
                    </>
                  )}
                </div>
              ))}
          </div>
        </div>
        {!etat && (
          <DonneesGraphique
            fichier={`${maladie}-${codeZone}-${saisonA}-${saisonB}`}
            colonnes={['Hiver', 'Semaine', 'Cas pour 100 000 hab.', 'IC 95 % bas', 'IC 95 % haut']}
            lignes={points
              .filter((p) => p.saison === saisonA || p.saison === saisonB)
              .map((p) => [p.saison, `${Math.floor(p.semaine / 100)} s${p.semaine % 100}`, p.taux100k, p.taux100kBas, p.taux100kHaut])}
          />
        )}
        {!etat && (
          <EnregistrerAnalyse
            typeGraphique="comparateur"
            config={{ maladie, zone: codeZone, nomZone: zone.nom, saisonA, saisonB }}
            titre={`Hiver ${saisonA} vs ${saisonB}`}
          />
        )}
      </section>

      <VueCovid />

      <VueRegions />

      <VueVaccination />

      <VueVirusVaccin />

      <VueFacteurs />
    </>
  )
}
