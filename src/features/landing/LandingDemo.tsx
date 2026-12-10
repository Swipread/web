import { useRef, useState, type MouseEvent } from 'react'
import { useToast } from '../../ui/feedback/toastContext'
import { AmbientField } from '../../ui/article/AmbientField'
import { ArticleActions } from '../../ui/article/ArticleActions'
import { ArticleCard } from '../../ui/article/ArticleCard'
import { useActiveIndex } from '../../ui/article/useActiveIndex'
import type { FeedCard } from '../../api/types'
import { demoFeed } from './demoFeed'
import styles from './LandingDemo.module.css'

const noFailures: ReadonlySet<string> = new Set()

type Props = {
  /** Invented articles to show, the feed's demo by default. */
  cards?: FeedCard[]
  label: string
  className?: string
}

/**
 * The real feed on invented articles, in a frame of the page: it scrolls (mouse, touch or arrow keys once focused),
 * its light changes from one article to the next, its buttons answer. Nothing is sent anywhere.
 */
export function LandingDemo({ cards: initial = demoFeed, label, className = '' }: Props) {
  const [cards, setCards] = useState<FeedCard[]>(initial)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const activeIndex = useActiveIndex(scrollerRef, cards.length)
  const toast = useToast()
  const toggle = (articleId: string, key: 'liked' | 'saved') =>
    setCards((list) => list.map((card) => (card.articleId === articleId ? { ...card, [key]: !card[key] } : card)))
  const explain = (event?: MouseEvent) => {
    event?.preventDefault()
    toast.show('Article inventé pour la démonstration.')
  }

  return (
    <div className={`${styles.frame} ${className}`} role="region" aria-label={label}>
      <AmbientField items={cards} activeIndex={activeIndex} failedImages={noFailures} />
      <div
        ref={scrollerRef}
        className={styles.scroller}
        // Focusable so the arrow keys scroll it, as in the feed.
        tabIndex={cards.length > 1 ? 0 : undefined}
      >
        {cards.map((card, index) => (
          <article
            key={card.articleId}
            data-index={index}
            className={styles.slide}
            aria-labelledby={`demo-${card.articleId}`}
          >
            <ArticleCard
              card={card}
              titleId={`demo-${card.articleId}`}
              withImage={Boolean(card.imageUrl)}
              current={index === (activeIndex ?? 0)}
              eager={index === 0}
              onImageError={() => {}}
              onOpen={explain}
              actions={
                <ArticleActions
                  card={card}
                  onToggleLike={() => toggle(card.articleId, 'liked')}
                  onToggleSave={() => toggle(card.articleId, 'saved')}
                  onShare={() => explain()}
                  onHide={() => explain()}
                />
              }
            />
          </article>
        ))}
      </div>
    </div>
  )
}
