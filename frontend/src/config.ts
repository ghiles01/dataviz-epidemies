/**
 * Adresse de l'API, lue dans frontend/.env (VITE_API_URL=http://localhost:8000).
 * Vide : le site n'utilise que la copie JSON de secours (cas de GitHub Pages sans backend).
 */
export const API_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export const API_CONFIGUREE = API_URL !== ''

/** Dossier de la copie JSON de secours (frontend/public/donnees/). */
export const DOSSIER_SECOURS = `${import.meta.env.BASE_URL}donnees/`
