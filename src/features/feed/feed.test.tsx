import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../app/routes'
import { session } from '../../lib/session'
import { feedItem, token, topics } from '../../test/fixtures'
import { setVisible } from '../../test/intersectionObserver'
import { renderRoutes } from '../../test/render'
import { apiUrl, server } from '../../test/server'

type Item = ReturnType<typeof feedItem>

function serveFeed(...pages: Item[][]) {
  const calls: Request[] = []
  server.use(
    http.get(apiUrl('/v1/feed'), ({ request }) => {
      calls.push(request)
      return HttpResponse.json({ items: pages[calls.length - 1] ?? [] })
    }),
  )
  return calls
}

const cards = () => screen.getAllByRole('article')
const slide = (index: number) => document.querySelector<HTMLElement>(`[data-index="${index}"]`)!

describe('feed', () => {
  beforeEach(() => {
    session.save(token)
  })

  it('shows each article with its source, date and reading time', async () => {
    const item = feedItem({ title: 'Les batteries solides', sourceName: 'Le Journal Tech', wordCount: 1380 })
    const calls = serveFeed([item])
    renderRoutes(routes)

    const card = await screen.findByRole('article', { name: 'Les batteries solides' })
    expect(within(card).getByText('Le Journal Tech')).toBeInTheDocument()
    expect(within(card).getByText('Il y a 2 h', { normalizer: (t) => t.replace(/\s/g, ' ') })).toBeInTheDocument()
    // Shown as « 6 min », read out in full.
    expect(within(card).getByText((_, element) => element?.textContent === '6 min de lecture')).toBeInTheDocument()

    const link = within(card).getByRole('link', { name: "Lire l'article chez Le Journal Tech (nouvel onglet)" })
    expect(link).toHaveAttribute('href', item.url)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')

    expect(calls[0].headers.get('X-Session-Id')).toMatch(/^s_/)
    expect(calls[0].headers.get('X-Device')).toBe('desktop')
  })

  it('says why each article is in the feed', async () => {
    serveFeed([
      feedItem({ title: 'Proche', reason: 'similar' }),
      feedItem({ title: 'Découverte', reason: 'explore' }),
      feedItem({ title: 'Sans raison', reason: 'trending' }),
    ])
    renderRoutes(routes)

    expect(within(await screen.findByRole('article', { name: 'Proche' })).getByText('Proche de vos lectures')).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: 'Découverte' })).getByText('Pour découvrir autre chose')).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: 'Sans raison' })).queryByText(/vos|découvrir/)).not.toBeInTheDocument()
  })

  it('drops a photo that fails to load and keeps the article readable', async () => {
    serveFeed([feedItem({ title: 'Image cassée', imageUrl: 'https://img.example.test/broken.jpg' })])
    renderRoutes(routes)

    const card = await screen.findByRole('article', { name: 'Image cassée' })
    const photo = card.querySelector('img')!
    expect(photo).toHaveAttribute('src', 'https://img.example.test/broken.jpg')
    fireEvent.error(photo)

    await waitFor(() => expect(card.querySelector('img')).toBeNull())
    expect(within(card).getByRole('link', { name: "Lire l'article chez Le Journal Tech (nouvel onglet)" })).toBeInTheDocument()
  })

  it('marks a long title so it keeps the regular size without a photo', async () => {
    const long = 'Un titre très long qui raconte tout ce qui se passe, ses causes, ses suites et ce que chacun en pense'
    serveFeed([feedItem({ title: long, imageUrl: undefined }), feedItem({ title: 'Titre court', imageUrl: undefined })])
    renderRoutes(routes)

    expect(await screen.findByRole('heading', { name: long })).toHaveAttribute('data-long', 'true')
    expect(screen.getByRole('heading', { name: 'Titre court' })).not.toHaveAttribute('data-long')
  })

  it('shows no reading time when the word count comes from the summary only', async () => {
    serveFeed([feedItem({ title: 'Une vidéo', wordCount: 40, wordCountFromSummary: true })])
    renderRoutes(routes)

    const card = await screen.findByRole('article', { name: 'Une vidéo' })
    expect(within(card).getByText('Le Journal Tech')).toBeInTheDocument()
    expect(within(card).queryByText(/min de lecture/)).not.toBeInTheDocument()
  })

  it('loads the next page before reaching the end', async () => {
    const first = Array.from({ length: 5 }, () => feedItem())
    const second = Array.from({ length: 5 }, () => feedItem())
    const calls = serveFeed(first, second)
    renderRoutes(routes)
    await screen.findByRole('article', { name: first[0].title })

    setVisible(slide(0))
    expect(calls).toHaveLength(1)

    // 3 cards remain below the second one.
    setVisible(slide(1))
    await waitFor(() => expect(cards()).toHaveLength(10))
    expect(calls).toHaveLength(2)
  })

  it('moves between cards with the arrow keys', async () => {
    serveFeed(Array.from({ length: 5 }, () => feedItem()))
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderRoutes(routes)
    await screen.findAllByRole('article')
    setVisible(slide(0))

    fireEvent.keyDown(document.body, { key: 'ArrowDown' })
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(slide(1))
    expect(slide(1)).toHaveFocus()

    // A second press before the scroll settles keeps going forward.
    fireEvent.keyDown(document.body, { key: 'ArrowDown' })
    expect(slide(2)).toHaveFocus()

    setVisible(slide(2))
    fireEvent.keyDown(document.body, { key: 'ArrowUp' })
    expect(slide(1)).toHaveFocus()
  })

  it('ignores arrow keys while typing in a field', async () => {
    serveFeed([feedItem(), feedItem()])
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderRoutes(routes)
    await screen.findAllByRole('article')

    const input = document.createElement('input')
    document.body.append(input)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(scrollIntoView).not.toHaveBeenCalled()
    input.remove()
  })

  it('removes a card marked as not interesting and focuses the next one', async () => {
    const [first, second] = [feedItem(), feedItem()]
    serveFeed([first, second, feedItem()])
    const { user } = renderRoutes(routes)
    const card = await screen.findByRole('article', { name: first.title })

    await user.click(within(card).getByRole('button', { name: 'Pas intéressé' }))

    expect(screen.queryByRole('article', { name: first.title })).not.toBeInTheDocument()
    expect(screen.getByRole('article', { name: second.title })).toHaveFocus()
    expect(screen.getByText('Article retiré de votre fil')).toBeInTheDocument()
  })

  it('puts a hidden card back in its place with « Annuler »', async () => {
    const [first, second] = [feedItem(), feedItem()]
    serveFeed([first, second, feedItem()])
    const { user } = renderRoutes(routes)
    const card = await screen.findByRole('article', { name: first.title })

    await user.click(within(card).getByRole('button', { name: 'Pas intéressé' }))
    await user.click(screen.getByRole('button', { name: 'Annuler' }))

    const back = await screen.findByRole('article', { name: first.title })
    expect(back).toHaveAttribute('data-index', '0')
    await waitFor(() => expect(back).toHaveFocus())
    expect(screen.queryByRole('button', { name: 'Annuler' })).not.toBeInTheDocument()
  })

  it('toggles like and save', async () => {
    const item = feedItem()
    serveFeed([item])
    const { user } = renderRoutes(routes)
    const card = await screen.findByRole('article', { name: item.title })

    const like = within(card).getByRole('button', { name: "J'aime" })
    await user.click(like)
    expect(like).toHaveAttribute('aria-pressed', 'true')
    await user.click(like)
    expect(like).toHaveAttribute('aria-pressed', 'false')

    const save = within(card).getByRole('button', { name: 'Sauvegarder' })
    await user.click(save)
    expect(save).toHaveAttribute('aria-pressed', 'true')
    await user.click(save)
    expect(save).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows the reaction state and main topic sent by the API', async () => {
    const item = feedItem({ liked: true, saved: true, topics: [topics[1], topics[0]] })
    const untagged = feedItem({ topics: [] })
    serveFeed([item, untagged])
    renderRoutes(routes)
    const card = await screen.findByRole('article', { name: item.title })

    expect(within(card).getByRole('button', { name: "J'aime" })).toHaveAttribute('aria-pressed', 'true')
    expect(within(card).getByRole('button', { name: 'Sauvegarder' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(card).getByText('Science')).toBeInTheDocument()
    expect(within(card).queryByText('Technologie')).not.toBeInTheDocument()
    const other = screen.getByRole('article', { name: untagged.title })
    expect(within(other).queryByText(/Technologie|Science/)).not.toBeInTheDocument()
  })

  it('reopens on the card left last time', async () => {
    const items = Array.from({ length: 4 }, () => feedItem())
    serveFeed(items)
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    sessionStorage.setItem('swipread.feed.articleId', items[2].articleId!)
    renderRoutes(routes)
    await screen.findAllByRole('article')

    expect(scrollIntoView.mock.contexts[0]).toBe(slide(2))
  })

  it('remembers the card on screen', async () => {
    const items = [feedItem(), feedItem()]
    serveFeed(items)
    renderRoutes(routes)
    await screen.findAllByRole('article')

    setVisible(slide(1))
    expect(sessionStorage.getItem('swipread.feed.articleId')).toBe(items[1].articleId)
  })

  it('offers a retry when the feed fails to load', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/v1/feed'), () =>
        ++calls === 1 ? new HttpResponse(null, { status: 503 }) : HttpResponse.json({ items: [feedItem()] }),
      ),
    )
    const { user } = renderRoutes(routes)

    await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
    expect((await screen.findAllByRole('article')).length).toBeGreaterThan(0)
  })

  it('explains an empty feed', async () => {
    serveFeed([])
    renderRoutes(routes)
    expect(await screen.findByText('Votre fil est vide pour le moment')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: "Modifier mes centres d'intérêt" })).toHaveAttribute('href', '/profil')
  })

  it('tells the reader when there is nothing left', async () => {
    serveFeed([feedItem()], [])
    renderRoutes(routes)
    await screen.findByRole('article')
    setVisible(slide(0))
    expect(await screen.findByText('Vous êtes à jour')).toBeInTheDocument()
  })
})
