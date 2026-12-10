import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { applySaveFromHistory } from '../../api/articleCache'
import { api, unwrap } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { tracker } from '../tracking/tracker'

const PAGE_SIZE = 20

/**
 * Saves or unsaves an article from the history. Like in the feed it is a `save` / `unsave` event: the history and
 * the cached feed change at once, the saved list is fetched again on its next visit.
 */
export function useHistorySave() {
  const queryClient = useQueryClient()
  return useCallback(
    (articleId: string, saved: boolean) => {
      tracker.track({ type: saved ? 'save' : 'unsave', articleId })
      applySaveFromHistory(queryClient, articleId, saved)
    },
    [queryClient],
  )
}

export function useHistory() {
  return useInfiniteQuery({
    queryKey: queryKeys.history,
    queryFn: async ({ pageParam, signal }) => {
      // Articles enter the history through `open` events: send pending ones first.
      await tracker.flush()
      return unwrap(
        api.GET('/v1/me/history', { params: { query: { cursor: pageParam, limit: PAGE_SIZE } }, signal }),
      )
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  })
}
