import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../../app/routes'
import { session } from '../../lib/session'
import { admin, token } from '../../test/fixtures'
import { renderRoutes } from '../../test/render'
import { apiUrl, server } from '../../test/server'

describe('admin access', () => {
  beforeEach(() => {
    session.save(token)
  })

  it('sends readers back to the feed and hides the admin links', async () => {
    const { router } = renderRoutes(routes, { path: '/admin/sources' })
    // <Navigate> redirects in an effect: wait for it before checking the active link.
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    // The link is already there before the redirect re-renders: retry the attribute too.
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Pour vous' })).toHaveAttribute('aria-current', 'page'),
    )
    expect(screen.queryByRole('link', { name: 'Sources' })).not.toBeInTheDocument()
  })

  it('shows the administration section to admins', async () => {
    server.use(http.get(apiUrl('/v1/me'), () => HttpResponse.json(admin)))
    const { user } = renderRoutes(routes, { path: '/profil' })
    const nav = await screen.findByRole('navigation', { name: 'Navigation principale' })

    await user.click(await within(nav).findByRole('link', { name: 'Admin' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Admin' })).toHaveAttribute('aria-current', 'page')

    // The column listing the admin pages.
    const adminTabs = screen.getByRole('navigation', { name: 'Administration' })
    await user.click(within(adminTabs).getByRole('link', { name: 'Thèmes' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Thèmes' })).toBeInTheDocument()
    await user.click(within(adminTabs).getByRole('link', { name: 'Sources' }))
    expect(await screen.findByRole('heading', { level: 1, name: "Sources d'articles" })).toBeInTheDocument()
    await user.click(within(adminTabs).getByRole('link', { name: 'Lecteurs' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Lecteurs' })).toBeInTheDocument()
    await user.click(within(adminTabs).getByRole('link', { name: 'Tableau de bord' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeInTheDocument()
  })

  it('opens the dashboard at /admin, its link current only there', async () => {
    server.use(http.get(apiUrl('/v1/me'), () => HttpResponse.json(admin)))
    const { user } = renderRoutes(routes, { path: '/admin' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeInTheDocument()
    const adminTabs = screen.getByRole('navigation', { name: 'Administration' })
    expect(within(adminTabs).getByRole('link', { name: 'Tableau de bord' })).toHaveAttribute('aria-current', 'page')

    await user.click(within(adminTabs).getByRole('link', { name: 'Thèmes' }))
    await screen.findByRole('heading', { level: 1, name: 'Thèmes' })
    expect(within(adminTabs).getByRole('link', { name: 'Tableau de bord' })).not.toHaveAttribute('aria-current')
  })

  it('explains a 403 from the API (role removed since login)', async () => {
    server.use(
      http.get(apiUrl('/v1/me'), () => HttpResponse.json(admin)),
      http.get(apiUrl('/v1/admin/sources'), () => new HttpResponse(null, { status: 403 })),
    )
    renderRoutes(routes, { path: '/admin/sources' })
    expect(await screen.findByRole('alert')).toHaveTextContent("Vous n'avez pas accès à cette page.")
  })
})
