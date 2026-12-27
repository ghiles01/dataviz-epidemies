/** Routes réservées aux comptes : connexion, analyses, articles (rédaction, soumission, validation).
 *  Toutes demandent le jeton de l'utilisateur connecté (voir auth/useAuth.ts). */
import { appelApi } from './client'
import type { Analyse, Article, ReponseConnexion, Role, StatutArticle, Utilisateur } from './types'

// --- Comptes
export function seConnecter(email: string, motDePasse: string): Promise<ReponseConnexion> {
  return appelApi('/api/auth/connexion', { methode: 'POST', corps: { email, motDePasse } })
}

export function lireMoi(jeton: string): Promise<Utilisateur> {
  return appelApi('/api/auth/moi', { jeton })
}

export interface NouveauCompte {
  email: string
  nom: string
  motDePasse: string
  role: Role
}

/** Admin seulement : tous les comptes, par nom. */
export function lireComptes(jeton: string): Promise<Utilisateur[]> {
  return appelApi('/api/auth/utilisateurs', { jeton })
}

/** Admin seulement : crée un compte (409 si l'email existe déjà, 422 si l'email ou le mot de passe ne va pas). */
export function creerCompte(jeton: string, compte: NouveauCompte): Promise<Utilisateur> {
  return appelApi('/api/auth/utilisateurs', { methode: 'POST', corps: compte, jeton })
}

// --- Analyses (graphiques enregistrés)
export interface NouvelleAnalyse {
  titre: string
  typeGraphique: string
  config: Record<string, unknown>
}

/** Mes analyses (toutes pour un admin), les plus récentes d'abord. */
export function lireAnalyses(jeton: string): Promise<Analyse[]> {
  return appelApi('/api/analyses', { jeton })
}

export function creerAnalyse(jeton: string, analyse: NouvelleAnalyse): Promise<Analyse> {
  return appelApi('/api/analyses', { methode: 'POST', corps: analyse, jeton })
}

export function supprimerAnalyse(jeton: string, id: number): Promise<void> {
  return appelApi(`/api/analyses/${id}`, { methode: 'DELETE', jeton })
}

// --- Articles
export interface ContenuArticle {
  titre: string
  chapeau: string
  texte: string
  analyseId: number | null
}

/** Mes articles ; pour un admin, tous les articles (statut = 'soumis' : ceux à valider). */
export function lireMesArticles(jeton: string, statut?: StatutArticle): Promise<Article[]> {
  return appelApi(`/api/redaction/articles${statut ? `?statut=${statut}` : ''}`, { jeton })
}

export function creerArticle(jeton: string, contenu: ContenuArticle): Promise<Article> {
  return appelApi('/api/redaction/articles', { methode: 'POST', corps: contenu, jeton })
}

/** Modifie un brouillon ou un article refusé (qui redevient brouillon) ; un admin modifie tous les articles. */
export function modifierArticle(jeton: string, id: number, contenu: ContenuArticle): Promise<Article> {
  return appelApi(`/api/redaction/articles/${id}`, { methode: 'PATCH', corps: contenu, jeton })
}

export function supprimerArticle(jeton: string, id: number): Promise<void> {
  return appelApi(`/api/redaction/articles/${id}`, { methode: 'DELETE', jeton })
}

export function soumettreArticle(jeton: string, id: number): Promise<Article> {
  return appelApi(`/api/redaction/articles/${id}/soumettre`, { methode: 'POST', jeton })
}

/** Admin seulement. */
export function publierArticle(jeton: string, id: number): Promise<Article> {
  return appelApi(`/api/redaction/articles/${id}/publier`, { methode: 'POST', jeton })
}

/** Admin seulement : retire un article du site sans le supprimer. */
export function cacherArticle(jeton: string, id: number): Promise<Article> {
  return appelApi(`/api/redaction/articles/${id}/cacher`, { methode: 'POST', jeton })
}

/** Admin seulement ; le commentaire est montré à l'auteur. */
export function refuserArticle(jeton: string, id: number, commentaire: string): Promise<Article> {
  return appelApi(`/api/redaction/articles/${id}/refuser`, { methode: 'POST', corps: { commentaire }, jeton })
}
