import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { tracker } from '../tracking/tracker'
import { renderRoutes } from '../../test/render'
import { apiUrl, server } from '../../test/server'

describe('landing page', () => {
  it('tells a visitor what Swipread is, one idea per section', async () => {
    renderRoutes(routes, { path: '/' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Des articles qui vous ressemblent, un défilement à la fois.' }),
    ).toBeInTheDocument()
    for (const name of [
      'Un article par écran.',
      "Chez l'éditeur, comme il l'a écrit.",
      'Vos lectures restent les vôtres.',
      'Questions fréquentes',
      'Votre fil vous attend.',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    expect(document.title).toBe('Swipread : des articles qui vous ressemblent')
  })

  it('shows the feed on invented articles without calling the API or the tracker', async () => {
    const track = vi.spyOn(tracker, 'track')
    let calls = 0
    server.use(http.all(apiUrl('/v1/*'), () => (calls++, HttpResponse.json({}))))
    const { user, router } = renderRoutes(routes, { path: '/' })
    const demo = await screen.findByRole('region', { name: 'Aperçu du fil, avec des articles inventés' })
    expect(within(demo).getAllByRole('article')).toHaveLength(4)

    const like = within(demo).getAllByRole('button', { name: "J'aime" })[0]
    await user.click(like)
    expect(like).toHaveAttribute('aria-pressed', 'true')

    await user.click(within(demo).getAllByRole('link', { name: /Lire l'article chez Sciences Hebdo/ })[0])
    expect(await screen.findByText('Article inventé pour la démonstration.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(calls).toBe(0)
    expect(track).not.toHaveBeenCalled()
    track.mockRestore()
  })

  it('lets the visitor try picking topics', async () => {
    const { user } = renderRoutes(routes, { path: '/' })
    const sport = await screen.findByRole('button', { name: /Sport/ })
    expect(sport).toHaveAttribute('aria-pressed', 'false')
    await user.click(sport)
    expect(sport).toHaveAttribute('aria-pressed', 'true')
  })

  it('answers the frequent questions on demand', async () => {
    const { user } = renderRoutes(routes, { path: '/' })
    const question = await screen.findByText('Swipread est-il gratuit ?')
    const answer = screen.getByText("Oui. Il n'y a ni abonnement ni publicité.")
    expect(answer).not.toBeVisible()
    await user.click(question)
    expect(answer).toBeVisible()
  })

  it('leads to sign-up and sign-in', async () => {
    renderRoutes(routes, { path: '/' })
    const signUps = await screen.findAllByRole('link', { name: 'Créer un compte' })
    expect(signUps.length).toBeGreaterThan(1)
    for (const link of signUps) expect(link).toHaveAttribute('href', '/inscription')
    for (const link of screen.getAllByRole('link', { name: 'Se connecter' })) {
      expect(link).toHaveAttribute('href', '/connexion')
    }
  })

  it('ends with a footer that leads to the legal notice', async () => {
    const { user, router } = renderRoutes(routes, { path: '/' })
    const footer = await screen.findByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Questions fréquentes' })).toHaveAttribute('href', '#questions')
    expect(within(footer).getByText('© 2026 Swipread')).toBeInTheDocument()
    await user.click(within(footer).getByRole('link', { name: 'Mentions légales' }))
    expect(router.state.location.pathname).toBe('/mentions-legales')
    expect(await screen.findByRole('heading', { level: 1, name: 'Mentions légales' })).toBeInTheDocument()
  })
})

describe('legal notice', () => {
  it('is open to visitors and names the editor and the host', async () => {
    renderRoutes(routes, { path: '/mentions-legales' })
    expect(await screen.findByRole('heading', { name: 'Éditeur' })).toBeInTheDocument()
    expect(screen.getByText('OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Swipread, accueil' })).toHaveAttribute('href', '/')
    expect(document.title).toBe('Mentions légales · Swipread')
  })
})
