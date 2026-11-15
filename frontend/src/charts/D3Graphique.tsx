import { useEffect, useRef } from 'react'

interface Props {
  /** Dessine dans le conteneur et renvoie une fonction de nettoyage. */
  dessiner: (conteneur: HTMLDivElement) => (() => void) | void
  /** Le graphique est redessiné quand une de ces valeurs change. */
  dependances: unknown[]
  className?: string
}

/**
 * Passerelle entre React et D3 : React fournit la <div>, D3 dessine tout ce qu'elle contient.
 * Le graphique est aussi redessiné quand la largeur de la <div> change.
 */
export function D3Graphique({ dessiner, dependances, className }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const conteneur = ref.current
    if (!conteneur) return
    let nettoyer = dessiner(conteneur)
    let largeur = conteneur.clientWidth
    const observateur = new ResizeObserver(() => {
      if (Math.abs(conteneur.clientWidth - largeur) < 8) return
      largeur = conteneur.clientWidth
      nettoyer?.()
      nettoyer = dessiner(conteneur)
    })
    observateur.observe(conteneur)
    return () => {
      observateur.disconnect()
      nettoyer?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependances)

  return <div ref={ref} className={`graphique ${className ?? ''}`} />
}
