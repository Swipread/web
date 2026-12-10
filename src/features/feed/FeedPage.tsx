import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { getErrorMessage } from '../../api/problem'
import { TopBar } from '../../ui/layout/TopBar'
import { prefersReducedMotion } from '../../lib/media'
import { EmptyState } from '../../ui/feedback/EmptyState'
import { ErrorState } from '../../ui/feedback/ErrorState'
import { Spinner } from '../../ui/feedback/Spinner'
import { useToast } from '../../ui/feedback/toastContext'
import { useShare } from '../../ui/share/useShare'
import { useFeedTracking } from '../tracking/useFeedTracking'
import { AmbientField } from '../../ui/article/AmbientField'
import { ArticleActions } from '../../ui/article/ArticleActions'
import { ArticleCard } from '../../ui/article/ArticleCard'
import { feedPosition } from '../../lib/feedPosition'
import { hasImage } from '../../ui/article/hasImage'
import { topicFieldClass } from '../../ui/topics/topicField'
import { useActiveIndex } from '../../ui/article/useActiveIndex'
import type { FeedCard } from '../../api/types'
import { useFeed } from './useFeed'
import { useFeedKeyboard } from './useFeedKeyboard'
import { usePendingHides } from './usePendingHides'
import styles from './FeedPage.module.css'

/** Load the next page when this many cards or fewer remain below the current one. */
const PREFETCH_REMAINING = 3

export function FeedPage() {
  const feed = useFeed()
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = feed
  const scrollerRef = useRef<HTMLDivElement>(null)
  const toast = useToast()
  // A card marked « Pas intéressé » leaves at once; it is dropped from the feed for good when its toast runs out.
  // The tracking needs the visible cards, which need the pending hides: the commit reaches it through a ref.
  const commitHide = useRef<(card: FeedCard, index: number) => void>(() => {})
  const { hiddenIds, hide: hideLater, undo } = usePendingHides((card, index) => commitHide.current(card, index))
  const items = useMemo(() => feed.items.filter((item) => !hiddenIds.has(item.articleId)), [feed.items, hiddenIds])
  const activeIndex = useActiveIndex(scrollerRef, items.length)
  const currentIndex = activeIndex ?? 0
  const { trackAction, trackOpen } = useFeedTracking(items, activeIndex)
  const { removeCard } = feed
  useEffect(() => {
    commitHide.current = (card, index) => {
      trackAction('hide', card, index)
      removeCard(card.articleId)
    }
  }, [trackAction, removeCard])
  // Card to bring back into view once an undone hide has put it back.
  const focusAfterUndo = useRef<string | null>(null)
  const shareCard = useShare()
  // Target of an in-flight keyboard scroll, so repeated presses keep moving forward.
  const pendingIndex = useRef<number | null>(null)
  const restored = useRef(false)
  // Slide to focus once a hidden card has left the list.
  const focusAfterHide = useRef<number | null>(null)
  const [failedImages, setFailedImages] = useState<ReadonlySet<string>>(() => new Set())
  const markImageFailed = (articleId: string) => setFailedImages((failed) => new Set(failed).add(articleId))

  const getSlide = (index: number) => scrollerRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`) ?? null

  const scrollToIndex = useCallback((index: number) => {
    const slide = scrollerRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)
    if (!slide) return
    pendingIndex.current = index
    slide.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    slide.focus({ preventScroll: true })
  }, [])

  const lastIndex = items.length - 1
  const goNext = useCallback(() => {
    const from = pendingIndex.current ?? currentIndex
    // Past the last card, land on the loading/end slide.
    scrollToIndex(Math.min(from + 1, lastIndex + 1))
  }, [currentIndex, lastIndex, scrollToIndex])
  const goPrevious = useCallback(() => {
    const from = pendingIndex.current ?? currentIndex
    scrollToIndex(Math.max(from - 1, 0))
  }, [currentIndex, scrollToIndex])
  useFeedKeyboard(goNext, goPrevious)

  // Reopen on the card left last time (after reading an article or visiting another page).
  useLayoutEffect(() => {
    if (restored.current || items.length === 0) return
    restored.current = true
    const index = items.findIndex((item) => item.articleId === feedPosition.get())
    if (index > 0) getSlide(index)?.scrollIntoView({ block: 'start' })
  }, [items])

  useEffect(() => {
    if (activeIndex === null) return
    if (pendingIndex.current === activeIndex) pendingIndex.current = null
    const card = items[activeIndex]
    if (card) feedPosition.set(card.articleId)
  }, [activeIndex, items])

  useEffect(() => {
    const remaining = items.length - 1 - currentIndex
    if (remaining <= PREFETCH_REMAINING && hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
      void fetchNextPage()
    }
  }, [currentIndex, items.length, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  // After hiding a card, move focus to the one that took its place.
  useEffect(() => {
    if (focusAfterHide.current === null) return
    getSlide(focusAfterHide.current)?.focus({ preventScroll: true })
    focusAfterHide.current = null
  }, [items])

  const toggleLike = (card: FeedCard, index: number) => {
    trackAction(card.liked ? 'unlike' : 'like', card, index)
    feed.updateCard(card.articleId, { liked: !card.liked })
  }

  const toggleSave = (card: FeedCard, index: number) => {
    trackAction(card.saved ? 'unsave' : 'save', card, index)
    feed.updateCard(card.articleId, { saved: !card.saved })
  }

  const share = async (card: FeedCard, index: number) => {
    const result = await shareCard(card)
    if (result === 'native' || result === 'clipboard') trackAction('share', card, index, { channel: result })
  }

  const hide = (card: FeedCard, index: number) => {
    focusAfterHide.current = index
    hideLater(card, index)
    toast.show('Article retiré de votre fil', {
      action: {
        label: 'Annuler',
        onClick: () => {
          if (undo(card.articleId)) focusAfterUndo.current = card.articleId
        },
      },
    })
  }

  // An undone hide: back to the card, where it was.
  useEffect(() => {
    const articleId = focusAfterUndo.current
    if (articleId === null) return
    focusAfterUndo.current = null
    const index = items.findIndex((item) => item.articleId === articleId)
    if (index >= 0) scrollToIndex(index)
  }, [items, scrollToIndex])

  const currentCard = items[currentIndex]
  const symbolLight =
    currentCard &&
    (hasImage(currentCard, failedImages) ? (
      <img src={currentCard.imageUrl} alt="" referrerPolicy="no-referrer" />
    ) : (
      <span className={topicFieldClass(currentCard.topics?.[0]?.slug)} />
    ))

  return (
    <div className={styles.page}>
      <AmbientField items={items} activeIndex={activeIndex} failedImages={failedImages} />
      <TopBar tone="ambient" symbolLight={symbolLight}>
        <h1 className={styles.title}>Pour vous</h1>
        <p className={styles.hint} aria-hidden="true">
          <kbd>↑</kbd>
          <kbd>↓</kbd> au clavier
        </p>
      </TopBar>

      {feed.isPending ? (
        <div className={styles.status}>
          <Spinner label="Chargement de votre fil…" />
        </div>
      ) : feed.isError && items.length === 0 ? (
        <div className={styles.status}>
          <ErrorState
            message={getErrorMessage(feed.error)}
            onRetry={() => void feed.refetch()}
            retrying={feed.isRefetching}
          />
        </div>
      ) : items.length === 0 && !hasNextPage ? (
        <div className={styles.status}>
          <EmptyState
            title="Votre fil est vide pour le moment"
            description="Ajoutez des centres d'intérêt pour découvrir de nouveaux articles."
            action={<Link to="/profil">Modifier mes centres d'intérêt</Link>}
          />
        </div>
      ) : (
        <div ref={scrollerRef} className={styles.scroller}>
          {/* The feed role holds the articles only; the loading / end slide follows outside it. */}
          <div role="feed" aria-label="Articles recommandés" aria-busy={isFetchingNextPage}>
            {items.map((card, index) => (
              <article
                key={card.articleId}
                data-index={index}
                tabIndex={-1}
                className={styles.slide}
                aria-labelledby={`card-title-${card.articleId}`}
                aria-posinset={index + 1}
                aria-setsize={hasNextPage ? -1 : items.length}
              >
                <ArticleCard
                  card={card}
                  titleId={`card-title-${card.articleId}`}
                  withImage={hasImage(card, failedImages)}
                  current={index === currentIndex}
                  eager={index === 0}
                  onImageError={() => markImageFailed(card.articleId)}
                  onOpen={() => trackOpen(card, index)}
                  actions={
                    <ArticleActions
                      card={card}
                      onToggleLike={() => toggleLike(card, index)}
                      onToggleSave={() => toggleSave(card, index)}
                      onShare={() => void share(card, index)}
                      onHide={() => hide(card, index)}
                    />
                  }
                />
              </article>
            ))}
          </div>
          <div data-index={items.length} tabIndex={-1} className={`${styles.slide} ${styles.endSlide}`}>
            {isFetchNextPageError ? (
              <ErrorState
                message={getErrorMessage(feed.error)}
                onRetry={() => void fetchNextPage()}
                retrying={isFetchingNextPage}
              />
            ) : hasNextPage ? (
              <Spinner label="Chargement des articles suivants…" />
            ) : (
              <EmptyState title="Vous êtes à jour" description="Revenez un peu plus tard pour de nouveaux articles." />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
