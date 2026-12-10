import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../../../app/routes'
import { session } from '../../../lib/session'
import { frenchSpacing } from '../../../lib/typography'
import { admin, readers, token } from '../../../test/fixtures'
import { renderRoutes } from '../../../test/render'
import { apiUrl, server } from '../../../test/server'

function renderReaders() {
  return renderRoutes(routes, { path: '/admin/lecteurs' })
}

const rowOf = async (name: RegExp) => (await screen.findByRole('rowheader', { name })).closest('tr')!

describe('admin readers', () => {
  beforeEach(() => {
    session.save(token)
    server.use(http.get(apiUrl('/v1/me'), () => HttpResponse.json(admin)))
  })

  it('lists the accounts with their role and activity', async () => {
    renderReaders()
    const lea = await rowOf(/^Léa Martin/)
    expect(within(lea).getByText('lea.martin@example.test')).toBeInTheDocument()
    expect(within(lea).getByText('Membre depuis novembre 2026')).toBeInTheDocument()
    expect(within(lea).getByText('Lecteur')).toBeInTheDocument()
    expect(within(lea).getByText('Actif il y a 2 h')).toBeInTheDocument()
    expect(within(lea).getByText('42 articles ouverts')).toBeInTheDocument()
    expect(within(lea).getByRole('button', { name: 'Nommer Léa Martin administrateur' })).toBeInTheDocument()

    // Without a display name the email names the account
    const sam = await rowOf(/^sam@example\.test/)
    expect(within(sam).getByText('Administrateur')).toBeInTheDocument()
    expect(within(sam).getByText('Email non vérifié')).toBeInTheDocument()
    expect(within(sam).getByText('Jamais actif')).toBeInTheDocument()
    expect(within(sam).getByText('0 article ouvert')).toBeInTheDocument()
    expect(within(sam).getByRole('button', { name: "Retirer l'accès admin de sam@example.test" })).toBeInTheDocument()
  })

  it('offers no action on your own account', async () => {
    renderReaders()
    const own = await rowOf(/admin@example\.test/)
    expect(own).toHaveTextContent(/^Admin\s\(vous\)/)
    expect(within(own).getByText('Votre compte')).toBeInTheDocument()
    expect(within(own).queryByRole('button')).not.toBeInTheDocument()
  })

  it('searches the email and the display name', async () => {
    const searches: (string | null)[] = []
    server.use(
      http.get(apiUrl('/v1/admin/users'), ({ request }) => {
        const q = new URL(request.url).searchParams.get('q')
        searches.push(q)
        return HttpResponse.json({ items: q === 'lea' ? [readers[0]] : q ? [] : readers })
      }),
    )
    const { user } = renderReaders()
    await rowOf(/^sam@example\.test/)

    await user.type(screen.getByRole('searchbox', { name: 'Rechercher un compte' }), 'lea')
    await screen.findByText(/^Membre depuis novembre/)
    await expect.poll(() => screen.queryByRole('rowheader', { name: /^sam@example\.test/ })).toBeNull()
    // One request once typing pauses, not one per keystroke
    expect(searches).toEqual([null, 'lea'])

    await user.clear(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), 'zoe')
    expect(await screen.findByText('Aucun compte ne correspond à « zoe »')).toBeInTheDocument()
  })

  it('loads the next page', async () => {
    server.use(
      http.get(apiUrl('/v1/admin/users'), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        return HttpResponse.json(cursor === 'c2' ? { items: [readers[1]] } : { items: [readers[0]], nextCursor: 'c2' })
      }),
    )
    const { user } = renderReaders()
    await rowOf(/^Léa Martin/)
    await user.click(screen.getByRole('button', { name: 'Charger plus' }))
    expect(await rowOf(/^sam@example\.test/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Charger plus' })).not.toBeInTheDocument()
  })

  it('names an administrator after confirmation', async () => {
    let body: unknown
    server.use(
      http.patch(apiUrl('/v1/admin/users/u_lea'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ ...readers[0], role: 'ADMIN' })
      }),
    )
    const { user } = renderReaders()
    const lea = await rowOf(/^Léa Martin/)
    await user.click(within(lea).getByRole('button', { name: 'Nommer Léa Martin administrateur' }))
    const dialog = screen.getByRole('dialog', { name: frenchSpacing('Nommer « Léa Martin » administrateur ?') })
    await user.click(within(dialog).getByRole('button', { name: 'Nommer administrateur' }))

    expect(await screen.findByText('Rôle de « Léa Martin » : administrateur')).toBeInTheDocument()
    expect(body).toEqual({ role: 'ADMIN' })
    expect(within(lea).getByText('Administrateur')).toBeInTheDocument()
    expect(within(lea).getByRole('button', { name: "Retirer l'accès admin de Léa Martin" })).toBeInTheDocument()
  })

  it('removes the admin access after confirmation', async () => {
    server.use(
      http.patch(apiUrl('/v1/admin/users/u_sam'), () => HttpResponse.json({ ...readers[1], role: 'READER' })),
    )
    const { user } = renderReaders()
    const sam = await rowOf(/^sam@example\.test/)
    await user.click(within(sam).getByRole('button', { name: "Retirer l'accès admin de sam@example.test" }))
    await user.click(screen.getByRole('button', { name: "Retirer l'accès" }))
    expect(await within(sam).findByText('Lecteur')).toBeInTheDocument()
  })

  it('deletes an account after confirmation', async () => {
    let deleted = false
    server.use(
      http.delete(apiUrl('/v1/admin/users/u_lea'), () => {
        deleted = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = renderReaders()
    const lea = await rowOf(/^Léa Martin/)
    await user.click(within(lea).getByRole('button', { name: 'Supprimer le compte de Léa Martin' }))
    const dialog = screen.getByRole('dialog', { name: frenchSpacing('Supprimer le compte de « Léa Martin » ?') })
    expect(dialog).toHaveTextContent('Un mail prévient la personne.')
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer le compte' }))

    expect(await screen.findByText('Compte supprimé')).toBeInTheDocument()
    expect(deleted).toBe(true)
    expect(screen.queryByRole('rowheader', { name: /^Léa Martin/ })).not.toBeInTheDocument()
  })

  it('drops an account deleted meanwhile (404)', async () => {
    server.use(
      http.delete(apiUrl('/v1/admin/users/u_lea'), () =>
        HttpResponse.json({ status: 404, title: 'Not Found' }, { status: 404 }),
      ),
    )
    const { user } = renderReaders()
    const lea = await rowOf(/^Léa Martin/)
    await user.click(within(lea).getByRole('button', { name: 'Supprimer le compte de Léa Martin' }))
    await user.click(screen.getByRole('button', { name: 'Supprimer le compte' }))

    expect(await screen.findByText("Ce compte n'existe plus")).toBeInTheDocument()
    expect(screen.queryByRole('rowheader', { name: /^Léa Martin/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('offers a retry when the list fails to load', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/v1/admin/users'), () => {
        calls += 1
        return calls === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json({ items: readers })
      }),
    )
    const { user } = renderReaders()
    await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
    expect(await rowOf(/^Léa Martin/)).toBeInTheDocument()
  })

  it('says when there is no account', async () => {
    server.use(http.get(apiUrl('/v1/admin/users'), () => HttpResponse.json({ items: [] })))
    renderReaders()
    expect(await screen.findByText('Aucun compte')).toBeInTheDocument()
  })
})
