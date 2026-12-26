export type Cellule = string | number | null

/** CSV lisible par Excel en français : séparateur « ; », virgule décimale, vide si la valeur manque. */
export function versCsv(colonnes: string[], lignes: Cellule[][]): string {
  const cellule = (v: Cellule) => {
    if (v === null) return ''
    const texte = typeof v === 'number' ? String(v).replace('.', ',') : v
    return /[";\n]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte
  }
  return [colonnes, ...lignes].map((l) => l.map(cellule).join(';')).join('\r\n')
}
