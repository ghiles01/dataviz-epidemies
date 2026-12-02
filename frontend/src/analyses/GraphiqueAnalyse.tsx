/** Redessine le graphique D3 d'une analyse enregistrée (tableau de bord, articles), grâce au registre. */
import { useEffect, useState } from 'react'
import { D3Graphique } from '../charts/D3Graphique'
import { type Dessin, preparerAnalyse } from '../charts/registre'

interface Props {
  typeGraphique: string
  config: Record<string, unknown>
}

export default function GraphiqueAnalyse({ typeGraphique, config }: Props) {
  // Le résultat est rangé avec sa clé : un changement d'analyse n'affiche jamais l'ancien graphique.
  const cle = `${typeGraphique}|${JSON.stringify(config)}`
  const [etat, setEtat] = useState<{ cle: string; dessin?: Dessin; erreur?: string } | null>(null)

  useEffect(() => {
    let actif = true
    preparerAnalyse(typeGraphique, config)
      .then((dessin) => actif && setEtat({ cle, dessin }))
      .catch((e: unknown) => actif && setEtat({ cle, erreur: e instanceof Error ? e.message : String(e) }))
    return () => {
      actif = false
    }
    // La clé résume typeGraphique et config.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle])

  if (etat?.cle !== cle) return <p className="chargement">Chargement du graphique…</p>
  if (etat.erreur || !etat.dessin) return <p className="erreur">Graphique indisponible : {etat.erreur}</p>
  const dessin = etat.dessin
  return <D3Graphique dessiner={(div) => dessin(div)} dependances={[dessin]} />
}
