import { useCallback, useEffect, useRef, useState } from 'react'
import { ACTION_TOAST_DURATION_MS } from '../../ui/feedback/toastContext'
import { tracker } from '../tracking/tracker'
import type { FeedCard } from '../../api/types'

type Pending = { card: FeedCard; index: number; timer: ReturnType<typeof setTimeout> }

/** A little past the toast, so « Annuler » clicked at its last moment still finds the hide pending. */
const COMMIT_DELAY_MS = ACTION_TOAST_DURATION_MS + 300

/**
 * « Pas intéressé » with a way back. The card leaves the feed at once, but its `hide` event is sent only when the
 * « Annuler » toast has run out (or earlier, if the page goes to the background, is closed or left), since the API has
 * no event to take a hide back. Until then, `undo` puts the card back where it was.
 */
export function usePendingHides(commit: (card: FeedCard, index: number) => void) {
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(() => new Set())
  const pending = useRef(new Map<string, Pending>())
  const commitRef = useRef(commit)
  useEffect(() => {
    commitRef.current = commit
  })

  const settle = useCallback((articleId: string) => {
    const entry = pending.current.get(articleId)
    if (!entry) return
    clearTimeout(entry.timer)
    pending.current.delete(articleId)
    // The id stays in hiddenIds: the cache removal may reach the page a render later, and the card must not flash back.
    commitRef.current(entry.card, entry.index)
  }, [])

  const settleAll = useCallback(() => {
    for (const articleId of [...pending.current.keys()]) settle(articleId)
  }, [settle])

  const hide = useCallback(
    (card: FeedCard, index: number) => {
      clearTimeout(pending.current.get(card.articleId)?.timer)
      const timer = setTimeout(() => settle(card.articleId), COMMIT_DELAY_MS)
      pending.current.set(card.articleId, { card, index, timer })
      setHiddenIds((ids) => new Set(ids).add(card.articleId))
    },
    [settle],
  )

  /** Puts the card back; false when its hide was already sent. */
  const undo = useCallback((articleId: string) => {
    const entry = pending.current.get(articleId)
    if (!entry) return false
    clearTimeout(entry.timer)
    pending.current.delete(articleId)
    setHiddenIds((ids) => {
      const next = new Set(ids)
      next.delete(articleId)
      return next
    })
    return true
  }, [])

  // The tab may never come back once hidden, and a closed or left page cannot undo anymore: send now.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'hidden' || pending.current.size === 0) return
      settleAll()
      // The tracker may have flushed before this listener ran: send the hides now too.
      void tracker.flush({ keepalive: true })
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    const stopExit = tracker.onExit(settleAll)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      stopExit()
      settleAll()
    }
  }, [settleAll])

  return { hiddenIds, hide, undo }
}
