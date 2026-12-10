import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { applyUnsaveFromSaved } from '../../api/articleCache'
import { api, unwrap } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { tracker } from '../tracking/tracker'

const PAGE_SIZE = 20

export function useSaved() {
  return useInfiniteQuery({
    queryKey: queryKeys.saved,
    queryFn: async ({ pageParam, signal }) => {
      // Saves travel as events: send pending ones first so a just-saved article is listed.
      await tracker.flush()
      return unwrap(
        api.GET('/v1/me/saved', { params: { query: { cursor: pageParam, limit: PAGE_SIZE } }, signal }),
      )
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
  })
}

/**
 * Removes an article from the saved list. Unsaving is an `unsave` event (there is no endpoint),
 * so the list and the cached feed are updated locally right away.
 */
export function useUnsave() {
  const queryClient = useQueryClient()
  return useCallback(
    (articleId: string) => {
      tracker.track({ type: 'unsave', articleId })
      applyUnsaveFromSaved(queryClient, articleId)
    },
    [queryClient],
  )
}
