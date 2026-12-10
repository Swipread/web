import { act, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../../../app/routes'
import { session } from '../../../lib/session'
import { admin, adminStatus, token } from '../../../test/fixtures'
import { renderRoutes } from '../../../test/render'
import { apiUrl, server } from '../../../test/server'

function renderDashboard() {
  return renderRoutes(routes, { path: '/admin' })
}

const section = (name: string) => screen.getByRole('region', { name })

describe('admin dashboard', () => {
  beforeEach(() => {
    session.save(token)
    server.use(http.get(apiUrl('/v1/me'), () => HttpResponse.json(admin)))
  })

  it('shows the figures of the last 7 days with their rates', async () => {
    renderDashboard()
    expect(await screen.findByText('Tout fonctionne')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '7 derniers jours' })).toHaveAttribute('aria-pressed', 'true')

    const reading = section('Lecture')
    expect(within(reading).getByText('9 830')).toBeInTheDocument()
    expect(within(reading).getByText('4 % des articles vus')).toBeInTheDocument()
    expect(within(reading).getByText('44 % des articles ouverts')).toBeInTheDocument()

    expect(within(section('Lecteurs')).getByText('dont 37 non vérifiés')).toBeInTheDocument()
    expect(within(section('Lecteurs')).getByText('412')).toBeInTheDocument()
    expect(within(section('Réactions')).getByText('188')).toBeInTheDocument()
    expect(within(section('Recommandations')).getByText('90 %')).toBeInTheDocument()
  })

  it('switches to the last 30 days', async () => {
    const { user } = renderDashboard()
    await user.click(await screen.findByRole('button', { name: '30 derniers jours' }))
    expect(screen.getByRole('button', { name: '30 derniers jours' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(section('Lecture')).getByText('38 420')).toBeInTheDocument()
    expect(within(section('Lecteurs')).getByText('903')).toBeInTheDocument()
  })

  it('puts what needs attention first, with the way to fix it', async () => {
    server.use(
      http.get(apiUrl('/v1/admin/status'), () =>
        HttpResponse.json({
          ...adminStatus,
          ingestion: { ...adminStatus.ingestion, failingSources: 2, sourcesWithoutTopics: 1 },
          feedLast24Hours: { shown: 40, fromRecommendations: 0 },
          mail: { pending: 3, oldestPendingAt: new Date(Date.now() - 42 * 60_000).toISOString(), failedLast7Days: 1 },
        }),
      ),
    )
    const { user, router } = renderDashboard()
    expect(await screen.findByText('2 sources en échec de lecture')).toBeInTheDocument()
    expect(screen.getByText('1 source active sans thème, donc non lue')).toBeInTheDocument()
    expect(screen.getByText("Aucun article du fil n'est venu des recommandations en 24 h")).toBeInTheDocument()
    expect(screen.getByText('1 mail abandonné en 7 jours')).toBeInTheDocument()
    expect(screen.queryByText('Tout fonctionne')).not.toBeInTheDocument()
    expect(within(section('Mails')).getByText('le plus ancien il y a 42 min')).toBeInTheDocument()

    await user.click(screen.getAllByRole('link', { name: 'Voir les sources' })[0])
    expect(router.state.location.pathname).toBe('/admin/sources')
  })

  it('offers a retry when the figures fail to load', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/v1/admin/stats'), () => {
        calls += 1
        return calls === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json({ readers: {}, daily: [] })
      }),
    )
    const { user } = renderDashboard()
    await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByText('Tout fonctionne')).toBeInTheDocument()
  })

  describe('reading curve', () => {
    it('reads a day with the arrow keys', async () => {
      const { user } = renderDashboard()
      const chart = await screen.findByRole('img', { name: /Articles ouverts et lus en entier par jour/ })
      act(() => chart.focus())
      // The page has other live regions (the toast): the readout is the one naming the series.
      const readout = () => screen.getAllByRole('status').find((element) => element.textContent?.includes('ouverts'))
      // Focus starts on today, the last day: 49 opened, 39 read.
      expect(readout()).toHaveTextContent('49 ouverts')
      expect(readout()).toHaveTextContent('39 lus en entier')
      await user.keyboard('{ArrowLeft}')
      expect(readout()).toHaveTextContent('48 ouverts')
      expect(readout()).toHaveTextContent('38 lus en entier')
    })

    it('shows the same figures as a table', async () => {
      const { user } = renderDashboard()
      const toggle = await screen.findByRole('button', { name: 'Afficher en tableau' })
      await user.click(toggle)
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
      const table = screen.getByRole('table')
      // Today first, then backwards: 31 rows with the header.
      expect(within(table).getAllByRole('row')).toHaveLength(31)
      expect(within(table).getByRole('rowheader', { name: "Aujourd'hui" })).toBeInTheDocument()
    })
  })
})
