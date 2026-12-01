/**
 * Survol lié entre plusieurs graphiques D3 : quand un graphique signale la région survolée, les autres
 * la mettent en valeur, sans redessiner et sans passer par l'état React.
 */
export type Ecouteur = (code: string | null) => void

export interface LienSurvol {
  /** Signale la région survolée (null = plus rien). */
  emettre: (code: string | null) => void
  /** Abonne un graphique ; renvoie la fonction de désabonnement (à appeler au nettoyage). */
  abonner: (ecouteur: Ecouteur) => () => void
}

export function creerLienSurvol(): LienSurvol {
  const ecouteurs = new Set<Ecouteur>()
  return {
    emettre: (code) => ecouteurs.forEach((e) => e(code)),
    abonner: (ecouteur) => {
      ecouteurs.add(ecouteur)
      return () => ecouteurs.delete(ecouteur)
    },
  }
}
