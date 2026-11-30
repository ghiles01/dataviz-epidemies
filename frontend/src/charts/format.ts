/**
 * Mise en forme à la française, partagée par tous les graphiques : nombres (« 1 793 », « 48,5 % »),
 * dates (« 12 déc. 1988 ») et semaines ISO.
 */
import * as d3 from 'd3'

const localeNombres = d3.formatLocale({
  decimal: ',',
  thousands: '\u00a0', // espace insécable (l'espace fine disparaît en gras avec certaines polices)
  grouping: [3],
  currency: ['', ' €'],
  percent: ' %',
})

const localeDates = d3.timeFormatLocale({
  dateTime: '%A %e %B %Y à %X',
  date: '%d/%m/%Y',
  time: '%H:%M:%S',
  periods: ['', ''],
  days: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  shortDays: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
  months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  shortMonths: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
})

/** Entier avec séparateur de milliers : 1793 → « 1 793 ». */
export const formatEntier = localeNombres.format(',.0f')

/** Pourcentage déjà exprimé en % avec une décimale : 48.5 → « 48,5 % ». */
export function formatPourcent(valeur: number): string {
  return `${localeNombres.format(',.1f')(valeur)} %`
}

/** Date courte, en UTC : « 12 déc. 1988 ». */
export const formatDateCourte = localeDates.utcFormat('%-d %b %Y')

/** Mois abrégé, en UTC : « sept. ». */
export const formatMois = localeDates.utcFormat('%b')

/** Lundi (en UTC) de la semaine ISO `numero` de l'année `annee`. */
export function lundiSemaineIso(annee: number, numero: number): Date {
  // Le 4 janvier est toujours dans la semaine 1.
  const quatreJanvier = new Date(Date.UTC(annee, 0, 4))
  const decalage = (quatreJanvier.getUTCDay() + 6) % 7 // 0 = lundi
  return new Date(Date.UTC(annee, 0, 4 - decalage + (numero - 1) * 7))
}

/** Lundi de la semaine codée AAAASS (ex. 198850 → 12 déc. 1988). */
export function lundiDeSemaine(semaine: number): Date {
  return lundiSemaineIso(Math.floor(semaine / 100), semaine % 100)
}
