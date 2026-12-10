import { useCallback, useMemo } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { patchFeedCard, removeFeedCard } from '../../api/articleCache'
import { api, unwrap } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import type { FeedCard } from '../../api/types'
import { getSessionId } from '../../lib/ids'
import { getDevice } from '../../lib/media'

type FeedPage = { items: FeedCard[] }

async function fetchFeedPage(signal: AbortSignal): Promise<FeedPage> {
  const response = await unwrap(
    api.GET('/v1/feed', {
      params: { header: { 'X-Session-Id': getSessionId(), 'X-Device': getDevice() } },
      signal,
    }),
  )
  const items = (response.items ?? []).flatMap((item) =>
    item.articleId ? [{ ...item, articleId: item.articleId, liked: item.liked ?? false, saved: item.saved ?? false }] : [],
  )
  return { items }
}

export function useFeed() {
  const queryClient = useQueryClient()
  const query = useInfiniteQuery({
    queryKey: queryKeys.feed,
    queryFn: ({ signal }) => fetchFeedPage(signal),
    initialPageParam: 0,
    // No cursor: each call returns the next articles. An empty page means the catalog is exhausted.
    getNextPageParam: (lastPage, pages) => (lastPage.items.length > 0 ? pages.length : undefined),
    // Refetching would replace pages with new articles: keep what was served.
    staleTime: Infinity,
    gcTime: 30 * 60_000,
  })

  const items = useMemo(() => {
    const seen = new Set<string>()
    return (query.data?.pages ?? [])
      .flatMap((page) => page.items)
      .filter((item) => !seen.has(item.articleId) && seen.add(item.articleId))
  }, [query.data])

  const updateCard = useCallback(
    (articleId: string, patch: Partial<Pick<FeedCard, 'liked' | 'saved'>>) =>
      patchFeedCard(queryClient, articleId, patch),
    [queryClient],
  )

  const removeCard = useCallback(
    (articleId: string) => removeFeedCard(queryClient, articleId),
    [queryClient],
  )

  return { ...query, items, updateCard, removeCard }
}
