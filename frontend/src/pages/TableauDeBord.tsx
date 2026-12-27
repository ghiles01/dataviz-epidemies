/**
 * Tableau de bord des analystes et des admins (maquette 5).
 *
 * Trois colonnes :
 * - à gauche, « Mes analyses » (graphiques enregistrés depuis Explorer) et « Articles » avec leur statut ;
 * - au centre, la rédaction d'un article : titre, chapeau, texte Markdown et graphique inséré, redessiné
 *   en D3 à partir de l'analyse choisie (charts/registre.ts) ;
 * - à droite, pour un admin, les articles soumis à valider (publier, ou refuser avec un commentaire).
 * Circuit d'un article : brouillon → soumis → publié ou refusé (un article refusé modifié redevient brouillon).
 * Un admin gère tous les articles : il publie directement, modifie un article en ligne, le cache (retiré du site sans
 * rien perdre), le publie de nouveau ou le supprime. « Aperçu » montre l'article comme sur le site.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import GraphiqueAnalyse from '../analyses/GraphiqueAnalyse'
import VueArticle from '../articles/VueArticle'
import {
  cacherArticle,
  creerArticle,
  lireAnalyses,
  lireMesArticles,
  modifierArticle,
  publierArticle,
  refuserArticle,
  soumettreArticle,
  supprimerAnalyse,
  supprimerArticle,
} from '../api/redaction'
import type { Analyse, Article, StatutArticle } from '../api/types'
import { segmenterTexte } from '../articles/segments'
import { useAuth } from '../auth/useAuth'
import { decrireAnalyse } from '../charts/registre'
import { API_CONFIGUREE } from '../config'
import PastilleStatut from './tableau-de-bord/PastilleStatut'
import ComptesAdmin from './tableau-de-bord/ComptesAdmin'
import ValidationAdmin from './tableau-de-bord/ValidationAdmin'

interface Brouillon {
  id: number | null
  titre: string
  chapeau: string
  texte: string
  analyseId: number | null
  statut: StatutArticle | null
  commentaireAdmin: string | null
  /** Analyse liée telle que renvoyée avec l'article (utile quand elle n'est pas dans « Mes analyses »). */
  analyse: Analyse | null
  auteurNom: string | null
  /** Graphiques renvoyés avec l'article (pour l'aperçu, quand ils ne sont pas dans « Mes analyses »). */
  analyses: Analyse[]
}

type Filtre = 'tous' | 'publies' | 'caches' | 'preparation'
const FILTRES: { code: Filtre; nom: string; garder: (a: Article) => boolean }[] = [
  { code: 'tous', nom: 'Tous', garder: () => true },
  { code: 'publies', nom: 'Publiés', garder: (a) => a.statut === 'publie' },
  { code: 'caches', nom: 'Cachés', garder: (a) => a.statut === 'cache' },
  { code: 'preparation', nom: 'En préparation', garder: (a) => !['publie', 'cache'].includes(a.statut) },
]

const VIDE: Brouillon = {
  id: null,
  titre: '',
  chapeau: '',
  texte: '',
  analyseId: null,
  statut: null,
  commentaireAdmin: null,
  analyse: null,
  auteurNom: null,
  analyses: [],
}

function depuisArticle(a: Article): Brouillon {
  return {
    id: a.id,
    titre: a.titre,
    chapeau: a.chapeau,
    texte: a.texte,
    analyseId: a.analyseId,
    statut: a.statut,
    commentaireAdmin: a.commentaireAdmin,
    analyse: a.analyse,
    auteurNom: a.auteurNom,
    analyses: a.analyses ?? [],
  }
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

export default function TableauDeBord() {
  const { utilisateur, jeton } = useAuth()
  const estAdmin = utilisateur?.role === 'admin'
  const [analyses, setAnalyses] = useState<Analyse[] | null>(null)
  const [articles, setArticles] = useState<Article[] | null>(null)
  const [erreurChargement, setErreurChargement] = useState<string | null>(null)
  const [brouillon, setBrouillon] = useState<Brouillon>(VIDE)
  const [enCours, setEnCours] = useState(false)
  const [retour, setRetour] = useState<{ type: 'succes' | 'erreur'; texte: string } | null>(null)

  const recharger = useCallback(async () => {
    if (!jeton) return
    try {
      const [a, b] = await Promise.all([lireAnalyses(jeton), lireMesArticles(jeton)])
      setAnalyses(a)
      setArticles(b)
      setErreurChargement(null)
    } catch (e) {
      setErreurChargement(message(e))
    }
  }, [jeton])

  useEffect(() => {
    if (!API_CONFIGUREE || !jeton) return
    let actif = true
    Promise.all([lireAnalyses(jeton), lireMesArticles(jeton)])
      .then(([a, b]) => {
        if (!actif) return
        setAnalyses(a)
        setArticles(b)
      })
      .catch((e: unknown) => actif && setErreurChargement(message(e)))
    return () => {
      actif = false
    }
  }, [jeton])

  // L'API donne à un analyste ses articles, à un admin tous les articles.
  const mesArticles = useMemo(
    () => (articles ?? []).filter((a) => estAdmin || a.auteurId === utilisateur?.id),
    [articles, estAdmin, utilisateur],
  )
  const [filtre, setFiltre] = useState<Filtre>('tous')
  const [apercu, setApercu] = useState(false)
  const articlesFiltres = mesArticles.filter(FILTRES.find((f) => f.code === filtre)?.garder ?? (() => true))
  const aValider = useMemo(() => (articles ?? []).filter((a) => a.statut === 'soumis'), [articles])

  const enLigneOuCache = brouillon.statut === 'publie' || brouillon.statut === 'cache'
  const modifiable = estAdmin || brouillon.statut === null || brouillon.statut === 'brouillon' || brouillon.statut === 'refuse'
  const analyseInseree =
    (analyses ?? []).find((a) => a.id === brouillon.analyseId) ??
    (brouillon.analyse?.id === brouillon.analyseId ? brouillon.analyse : null)

  function changer<K extends keyof Brouillon>(cle: K, valeur: Brouillon[K]) {
    setBrouillon((b) => ({ ...b, [cle]: valeur }))
  }

  // Insère « [graphique:N] » sur sa propre ligne, à l'endroit du curseur (ou à la fin du texte).
  const zoneTexte = useRef<HTMLTextAreaElement>(null)
  function insererDansTexte(analyse: Analyse) {
    const champ = zoneTexte.current
    const texte = brouillon.texte
    const position = champ && document.activeElement === champ ? champ.selectionStart : texte.length
    const avant = texte.slice(0, position).replace(/[ \t]*$/, '')
    const apres = texte.slice(position).replace(/^[ \t]*/, '')
    const ligne = `[graphique:${analyse.id}]`
    const debut = avant === '' || avant.endsWith('\n\n') ? '' : avant.endsWith('\n') ? '\n' : '\n\n'
    const fin = apres.startsWith('\n\n') ? '' : apres.startsWith('\n') ? '\n' : '\n\n'
    changer('texte', `${avant}${debut}${ligne}${fin}${apres}`)
    if (brouillon.analyseId === null) changer('analyseId', analyse.id)
    requestAnimationFrame(() => {
      const curseur = avant.length + debut.length + ligne.length + fin.length
      champ?.focus()
      champ?.setSelectionRange(curseur, curseur)
    })
  }

  function ouvrir(article: Article | null) {
    setBrouillon(article ? depuisArticle(article) : VIDE)
    setRetour(null)
    setApercu(false)
  }

  /** Enregistre le brouillon (création ou modification) et renvoie l'article à jour. */
  async function enregistrer(): Promise<Article | null> {
    if (!jeton) return null
    if (!brouillon.titre.trim()) {
      setRetour({ type: 'erreur', texte: 'Donnez un titre à l’article.' })
      return null
    }
    const contenu = {
      titre: brouillon.titre.trim(),
      chapeau: brouillon.chapeau,
      texte: brouillon.texte,
      analyseId: brouillon.analyseId,
    }
    const article =
      brouillon.id === null ? await creerArticle(jeton, contenu) : await modifierArticle(jeton, brouillon.id, contenu)
    setBrouillon(depuisArticle(article))
    return article
  }

  async function action(faire: () => Promise<string | null>) {
    setEnCours(true)
    setRetour(null)
    try {
      const texte = await faire()
      if (texte) setRetour({ type: 'succes', texte })
      await recharger()
    } catch (e) {
      setRetour({ type: 'erreur', texte: message(e) })
    } finally {
      setEnCours(false)
    }
  }

  const enregistrerBrouillon = () =>
    action(async () => {
      const article = await enregistrer()
      if (!article) return null
      return article.statut === 'publie' ? 'Modifications en ligne.' : 'Article enregistré.'
    })
  /** Admin : enregistre ce qui est dans l'éditeur, puis met en ligne. */
  const publierBrouillon = () =>
    action(async () => {
      const article = await enregistrer()
      if (!article || !jeton) return null
      setBrouillon(depuisArticle(await publierArticle(jeton, article.id)))
      return 'Article publié sur le site.'
    })
  const cacher = (article: { id: number; titre: string }) =>
    action(async () => {
      if (!jeton) return null
      const cache = await cacherArticle(jeton, article.id)
      // Garder le texte en cours de modification dans l'éditeur.
      if (brouillon.id === cache.id) setBrouillon((b) => ({ ...b, statut: cache.statut }))
      return `« ${cache.titre} » n'est plus sur le site. Rien n'est supprimé.`
    })
  const soumettre = () =>
    action(async () => {
      const article = await enregistrer()
      if (!article || !jeton) return null
      setBrouillon(depuisArticle(await soumettreArticle(jeton, article.id)))
      return 'Article soumis : un administrateur va le relire.'
    })
  const supprimer = () =>
    action(async () => {
      if (!jeton || brouillon.id === null) return null
      if (!window.confirm(`Supprimer définitivement l'article « ${brouillon.titre} » ? Pour le retirer du site sans le perdre, utilisez plutôt « Cacher ».`)) return null
      await supprimerArticle(jeton, brouillon.id)
      setBrouillon(VIDE)
      return 'Article supprimé.'
    })
  const retirerAnalyse = (analyse: Analyse) =>
    action(async () => {
      if (!jeton) return null
      if (!window.confirm(`Supprimer l'analyse « ${analyse.titre} » ?`)) return null
      await supprimerAnalyse(jeton, analyse.id)
      if (brouillon.analyseId === analyse.id) changer('analyseId', null)
      return 'Analyse supprimée.'
    })
  const publier = (article: Article) =>
    action(async () => {
      if (!jeton) return null
      const publie = await publierArticle(jeton, article.id)
      if (brouillon.id === publie.id) setBrouillon((b) => ({ ...b, statut: publie.statut, commentaireAdmin: null }))
      return `« ${publie.titre} » est publié sur le site.`
    })
  const refuser = (article: Article, commentaire: string) =>
    action(async () => {
      if (!jeton) return null
      const refuse = await refuserArticle(jeton, article.id, commentaire)
      if (brouillon.id === refuse.id) setBrouillon(depuisArticle(refuse))
      return `« ${refuse.titre} » est renvoyé à son auteur.`
    })

  // Article fabriqué à partir de l'éditeur, avec ses graphiques dans l'ordre du texte.
  const connues = [...(analyses ?? []), ...brouillon.analyses, ...(brouillon.analyse ? [brouillon.analyse] : [])]
  const ids = [brouillon.analyseId, ...segmenterTexte(brouillon.texte).flatMap((x) => (x.type === 'graphique' ? [x.id] : []))]
  const articleApercu: Article = {
    id: brouillon.id ?? 0,
    titre: brouillon.titre || 'Sans titre',
    chapeau: brouillon.chapeau,
    texte: brouillon.texte,
    statut: brouillon.statut ?? 'brouillon',
    analyseId: brouillon.analyseId,
    analyse: analyseInseree,
    analyses: [...new Set(ids)].flatMap((id) => connues.find((a) => a.id === id) ?? []),
    auteurId: 0,
    auteurNom: brouillon.auteurNom ?? utilisateur?.nom ?? '',
    commentaireAdmin: null,
    creeLe: '',
    modifieLe: '',
    publieLe: null,
  }

  if (!API_CONFIGUREE)
    return (
      <section>
        <h1>Tableau de bord</h1>
        <p className="erreur">L'API n'est pas configurée : le tableau de bord en a besoin.</p>
      </section>
    )

  return (
    <div className={`tdb ${estAdmin ? 'tdb-admin' : ''}`}>
      {/* --- Colonne gauche : analyses et articles --- */}
      <div className="tdb-colonne">
        <div className="tdb-carte">
          <div className="tdb-carte-titre">
            <h2>Articles</h2>
            <button type="button" className="lien-action" onClick={() => ouvrir(null)}>
              + Nouveau
            </button>
          </div>
          {mesArticles.length > 0 && (
            <select className="tdb-filtre" aria-label="Filtrer les articles" value={filtre} onChange={(e) => setFiltre(e.target.value as Filtre)}>
              {FILTRES.map((f) => (
                <option key={f.code} value={f.code}>
                  {f.nom} ({mesArticles.filter((a) => f.garder(a)).length})
                </option>
              ))}
            </select>
          )}
          {articles !== null && articlesFiltres.length === 0 && <p className="tdb-vide">Aucun article ici.</p>}
          <ul className="tdb-liste">
            {articlesFiltres.map((a) => (
              <li key={a.id} className={a.id === brouillon.id ? 'choisi' : ''}>
                <button type="button" className="tdb-element" onClick={() => ouvrir(a)}>
                  <span className="tdb-element-titre">{a.titre}</span>
                  <span className="tdb-element-detail">
                    <PastilleStatut statut={a.statut} />
                    {a.auteurId !== utilisateur?.id && ` par ${a.auteurNom}`}
                  </span>
                </button>
                {estAdmin && (a.statut === 'publie' || a.statut === 'cache') && (
                  <button
                    type="button"
                    className="tdb-inserer"
                    disabled={enCours}
                    aria-label={`${a.statut === 'publie' ? 'Cacher' : 'Publier'} l'article ${a.titre}`}
                    onClick={() => (a.statut === 'publie' ? cacher(a) : publier(a))}
                  >
                    {a.statut === 'publie' ? 'Cacher' : 'Publier'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="tdb-carte">
          <div className="tdb-carte-titre">
            <h2>Mes analyses</h2>
            <Link to="/explorer" className="lien-action">
              + Nouvelle
            </Link>
          </div>
          {erreurChargement && <p className="erreur">Impossible de charger : {erreurChargement}</p>}
          {!erreurChargement && analyses === null && <p className="chargement">Chargement…</p>}
          {analyses?.length === 0 && (
            <p className="tdb-vide">
              Aucune analyse. Dans <Link to="/explorer">Explorer</Link>, réglez un graphique puis « Enregistrer comme
              analyse ».
            </p>
          )}
          <ul className="tdb-liste tdb-liste-analyses">
            {(analyses ?? []).map((a) => (
              <li key={a.id} className={a.id === brouillon.analyseId ? 'choisi' : ''}>
                <button
                  type="button"
                  className="tdb-element"
                  disabled={!modifiable}
                  title={modifiable ? 'Choisir comme graphique principal de l’article' : undefined}
                  onClick={() => changer('analyseId', a.id)}
                >
                  <span className="tdb-element-titre">{a.titre}</span>
                  <span className="tdb-element-detail">{decrireAnalyse(a.typeGraphique, a.config)}</span>
                </button>
                {modifiable && (
                  <button
                    type="button"
                    className="tdb-inserer"
                    title="Insérer ce graphique dans le texte, à l’endroit du curseur"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insererDansTexte(a)}
                  >
                    + texte
                  </button>
                )}
                <button
                  type="button"
                  className="tdb-supprimer"
                  aria-label={`Supprimer l'analyse ${a.titre}`}
                  onClick={() => retirerAnalyse(a)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>


      </div>

      {/* --- Colonne centrale : rédaction --- */}
      <section className="tdb-centre" aria-labelledby="titre-redaction">
        <h1 id="titre-redaction">{brouillon.id === null ? 'Rédiger un article' : modifiable ? 'Modifier l’article' : 'Lire l’article'}</h1>
        <p className="chapeau">Les articles publiés apparaissent sur le site public avec leurs graphiques interactifs.</p>

        <div className="tdb-carte tdb-editeur">
          {brouillon.statut && (
            <div className="tdb-etat">
              <PastilleStatut statut={brouillon.statut} />
              {brouillon.auteurNom && brouillon.auteurNom !== utilisateur?.nom && <span>par {brouillon.auteurNom}</span>}
              {brouillon.statut === 'soumis' && <span>En attente de validation par un administrateur.</span>}
              {brouillon.statut === 'publie' && (
                <span>
                  Visible sur le site : <Link to={`/articles/${brouillon.id}`}>voir l’article</Link>
                </span>
              )}
              {brouillon.statut === 'cache' && <span>Retiré du site, conservé ici.</span>}
            </div>
          )}
          {brouillon.statut === 'refuse' && brouillon.commentaireAdmin && (
            <div className="tdb-commentaire">
              <strong>Commentaire de l'administrateur :</strong> {brouillon.commentaireAdmin}
              <br />
              Modifiez l'article puis soumettez-le de nouveau.
            </div>
          )}

          <label htmlFor="article-titre">Titre</label>
          <input
            id="article-titre"
            className="tdb-titre"
            value={brouillon.titre}
            maxLength={200}
            readOnly={!modifiable}
            onChange={(e) => changer('titre', e.target.value)}
          />

          <label htmlFor="article-chapeau">Chapeau</label>
          <input
            id="article-chapeau"
            value={brouillon.chapeau}
            placeholder="Une phrase qui résume l'article"
            readOnly={!modifiable}
            onChange={(e) => changer('chapeau', e.target.value)}
          />

          <label htmlFor="article-texte">Texte (Markdown)</label>
          <textarea
            ref={zoneTexte}
            id="article-texte"
            rows={12}
            value={brouillon.texte}
            placeholder={'## Ce que montrent les données\n…\n\n[graphique]\n\n## Limites\n…'}
            readOnly={!modifiable}
            onChange={(e) => changer('texte', e.target.value)}
          />
          <p className="tdb-aide">
            Titres avec ##, listes avec -, **gras**. Une ligne <code>[graphique]</code> place le graphique principal ;
            une ligne <code>[graphique:N]</code> place une autre de vos analyses (bouton « + texte » à gauche). Sur le
            site, les graphiques s'affichent à droite du texte, un onglet par graphique.
          </p>

          <div className="tdb-graphique-titre">
            <label htmlFor="article-analyse">Graphique principal</label>
            <select
              id="article-analyse"
              value={brouillon.analyseId ?? ''}
              disabled={!modifiable}
              onChange={(e) => changer('analyseId', e.target.value === '' ? null : Number(e.target.value))}
            >
              <option value="">Aucun graphique</option>
              {analyseInseree && !(analyses ?? []).some((a) => a.id === analyseInseree.id) && (
                <option value={analyseInseree.id}>{analyseInseree.titre}</option>
              )}
              {(analyses ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.titre}
                </option>
              ))}
            </select>
          </div>
          <div className="tdb-graphique">
            {analyseInseree ? (
              <>
                <p className="tdb-element-detail">{decrireAnalyse(analyseInseree.typeGraphique, analyseInseree.config)}</p>
                <GraphiqueAnalyse typeGraphique={analyseInseree.typeGraphique} config={analyseInseree.config} />
              </>
            ) : (
              <p className="tdb-vide">Choisissez une de vos analyses pour l'insérer dans l'article.</p>
            )}
          </div>

          <div className="tdb-boutons">
            {modifiable && (
              <>
                <button type="button" className="bouton-secondaire" disabled={enCours} onClick={enregistrerBrouillon}>
                  {enLigneOuCache ? 'Enregistrer les modifications' : 'Enregistrer le brouillon'}
                </button>
                <button type="button" className="bouton-secondaire" aria-pressed={apercu} onClick={() => setApercu((v) => !v)}>
                  {apercu ? 'Fermer l’aperçu' : 'Aperçu'}
                </button>
                {!estAdmin && (
                  <button type="button" className="bouton-noir" disabled={enCours} onClick={soumettre}>
                    Soumettre pour validation
                  </button>
                )}
                {estAdmin && brouillon.statut !== 'publie' && (
                  <button type="button" className="bouton-noir" disabled={enCours} onClick={publierBrouillon}>
                    {brouillon.statut === 'cache' ? 'Publier de nouveau' : 'Publier'}
                  </button>
                )}
                {estAdmin && brouillon.statut === 'publie' && brouillon.id !== null && (
                  <button
                    type="button"
                    className="bouton-secondaire"
                    disabled={enCours}
                    onClick={() => cacher({ id: brouillon.id as number, titre: brouillon.titre })}
                  >
                    Cacher du site
                  </button>
                )}
              </>
            )}
            {brouillon.id !== null && (brouillon.statut !== 'publie' || estAdmin) && (
              <button type="button" className="bouton-danger" disabled={enCours} onClick={supprimer}>
                Supprimer
              </button>
            )}
          </div>
          {retour && (
            <p className={retour.type === 'erreur' ? 'erreur' : 'succes'} role="status">
              {retour.texte}
            </p>
          )}
        </div>
        {apercu && (
          <div className="tdb-carte tdb-apercu">
            <p className="tdb-aide">Aperçu : l'article tel que les lecteurs le verront (non enregistré tant que vous ne cliquez pas sur Enregistrer).</p>
            <VueArticle article={articleApercu} uneColonne />
          </div>
        )}
      </section>

      {/* --- Colonne droite : validation et comptes (admin), ou rappel du circuit --- */}
      <aside className="tdb-colonne">
        {estAdmin ? (
          <>
            <ValidationAdmin
              articles={aValider}
              enCours={enCours}
              surLire={ouvrir}
              surPublier={publier}
              surRefuser={refuser}
            />
            <ComptesAdmin />
          </>
        ) : (
          <div className="tdb-carte tdb-circuit">
            <h2>Circuit d'un article</h2>
            <ol>
              <li>
                <PastilleStatut statut="brouillon" /> vous rédigez, enregistrez autant que nécessaire ;
              </li>
              <li>
                <PastilleStatut statut="soumis" /> un administrateur relit ;
              </li>
              <li>
                <PastilleStatut statut="publie" /> l'article paraît sur le site, ou <PastilleStatut statut="refuse" />{' '}
                il revient avec un commentaire.
              </li>
            </ol>
          </div>
        )}
      </aside>
    </div>
  )
}
