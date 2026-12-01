import { afterEach, describe, expect, it, vi } from 'vitest'
import { lirePublic, viderCache } from './client'

// Ces tests décrivent le site sans API (GitHub Pages) : on neutralise un éventuel frontend/.env local.
vi.mock('../config', () => ({ API_URL: '', API_CONFIGUREE: false, DOSSIER_SECOURS: '/donnees/' }))

afterEach(() => {
  viderCache()
  vi.unstubAllGlobals()
})

describe('lirePublic', () => {
  it('lit la copie de secours quand l’API n’est pas configurée, une seule fois', async () => {
    const appel = vi.fn(async () => new Response(JSON.stringify([{ code: 'FR' }])))
    vi.stubGlobal('fetch', appel)
    const a = await lirePublic('/api/donnees/zones', 'zones.json')
    const b = await lirePublic('/api/donnees/zones', 'zones.json')
    expect(a).toEqual([{ code: 'FR' }])
    expect(b).toBe(a)
    expect(appel).toHaveBeenCalledTimes(1)
    expect(appel).toHaveBeenCalledWith('/donnees/zones.json')
  })

  it('oublie un échec pour pouvoir réessayer', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    await expect(lirePublic('/x', 'x.json')).rejects.toThrow('404')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('1')))
    await expect(lirePublic('/x', 'x.json')).resolves.toBe(1)
  })
})
