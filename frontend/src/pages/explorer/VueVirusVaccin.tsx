/** Vue « Quel virus, quel vaccin, quel hiver ? » (maquette 4, tâche T3). */
import { useEffect, useMemo, useState } from 'react'
import EnregistrerAnalyse from '../../analyses/EnregistrerAnalyse'
import { lireCroisementsSaisons, lireVirusSaison } from '../../api/donnees'
import type { LigneSaison, VirusSaison } from '../../api/types'
import { D3Graphique } from '../../charts/D3Graphique'
import { dessinerVirusVaccin, preparerVirusVaccin } from '../../charts/virusVaccin'
import ARetenir from './ARetenir'
import DonneesGraphique from './DonneesGraphique'
import { resumeVirusVaccin } from './resumes'

export default function VueVirusVaccin() {
  const [donnees, setDonnees] = useState<{ lignes: LigneSaison[]; virus: VirusSaison[] } | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([lireCroisementsSaisons(), lireVirusSaison()])
      .then(([lignes, virus]) => setDonnees({ lignes, virus }))
      .catch((e: unknown) => setErreur(e instanceof Error ? e.message : String(e)))
  }, [])

  const saisons = useMemo(() => (donnees ? preparerVirusVaccin(donnees.lignes, donnees.virus) : []), [donnees])

  const resume = useMemo(() => resumeVirusVaccin(saisons), [saisons])

  return (
    <section id="virus-vaccin" className="section-vue">
      <h2>Quel virus, quel vaccin, quel hiver ?</h2>
      <p className="chapeau">
        Trois graphiques alignés sur les mêmes saisons
        {saisons.length > 0 && ` (${saisons[0].saison} → ${saisons[saisons.length - 1].saison})`}, chacun avec sa propre
        échelle. Les hivers dominés par H3N2, ou ceux où le vaccin correspondait mal au virus, sont-ils plus forts ?
      </p>
      {resume && <ARetenir>{resume}</ARetenir>}
      <div className="carte-graphique">
        {erreur && <p className="erreur">Impossible de charger les données : {erreur}</p>}
        {!erreur && !donnees && <p className="chargement">Chargement des données…</p>}
        {saisons.length > 0 && (
          <D3Graphique dessiner={(div) => dessinerVirusVaccin(div, saisons)} dependances={[saisons]} />
        )}
        {saisons.length > 0 && (
          <p className="note-graphique">
            Survoler une saison éclaire sa colonne dans les trois graphiques ; cliquer sur un sous-type de la légende
            l'isole. ▲ : l'OMS a changé la souche H3N2 du vaccin cette année-là, signe que le virus avait évolué.
            Efficacité mesurée aux États-Unis (CDC), utilisée faute de série européenne homogène ; 2020-21 non estimée
            (n.e.). Saisons complètes seulement ; depuis mars 2020, la grippe est estimée via l'indicateur « infection
            respiratoire aiguë ».
            <br />
            Sources : réseau Sentinelles (Inserm, Sorbonne Université), OMS FluNet (virus détectés en France), OMS
            (composition des vaccins), CDC (efficacité du vaccin).
          </p>
        )}
      </div>
      {saisons.length > 0 && (
        <DonneesGraphique
          fichier="virus-et-vaccin"
          colonnes={['Hiver', 'Pic', 'H1N1 (%)', 'H3N2 (%)', 'B (%)', 'Virus détectés', 'Efficacité (%)', 'IC bas', 'IC haut', 'Souche H3N2 changée']}
          lignes={saisons.map((s) => [
            s.saison,
            s.pic,
            ...(['partH1n1', 'partH3n2', 'partB'] as const).map((c) => (s.parts[c] === null ? null : Math.round((s.parts[c] as number) * 1000) / 10)),
            s.nbVirus,
            s.efficacite,
            s.efficaciteBas,
            s.efficaciteHaut,
            s.soucheH3n2Changee === null ? null : s.soucheH3n2Changee ? 'oui' : 'non',
          ])}
        />
      )}
      {saisons.length > 0 && (
        <EnregistrerAnalyse
          typeGraphique="virus_vaccin"
          config={{}}
          titre={`Sous-types ${saisons[0].saison.slice(0, 4)}-${saisons[saisons.length - 1].saison.slice(0, 2)}${saisons[saisons.length - 1].saison.slice(5)}`}
        />
      )}
    </section>
  )
}
