/** Adresse de l'Explorer ouverte sur une vue et ses réglages (routeur en hash : #/explorer?…). */
export function lienExplorer(vue: string, reglages: Record<string, string | undefined>): string {
  const parametres = new URLSearchParams({ vue })
  for (const [cle, valeur] of Object.entries(reglages)) if (valeur) parametres.set(cle, valeur)
  return `${window.location.origin}${window.location.pathname}#/explorer?${parametres}`
}
