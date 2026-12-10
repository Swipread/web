import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { feedPosition } from '../lib/feedPosition'
import { queryKeys } from './queryKeys'
import type { FeedCard, Schema } from './types'

/**
 * Cache updates that span several article lists (feed, saved, history). They live here, not in a feature,
 * so a page never reaches into another page's cache.
 */

type FeedPage = { items: FeedCard[] }
type SavedPage = Schema<'SavedPageResponse'>
type HistoryPage = Schema<'HistoryPageResponse'>

function updateFeedPages(queryClient: QueryClient, update: (items: FeedCard[]) => FeedCard[]) {
  queryClient.setQueryData<InfiniteData<FeedPage>>(queryKeys.feed, (data) =>
    data && { ...data, pages: data.pages.map((page) => ({ items: update(page.items) })) },
  )
}

/** Updates a card's reaction state in the cached feed. */
export function patchFeedCard(
  queryClient: QueryClient,
  articleId: string,
  patch: Partial<Pick<FeedCard, 'liked' | 'saved'>>,
) {
  updateFeedPages(queryClient, (list) =>
    list.map((item) => (item.articleId === articleId ? { ...item, ...patch } : item)),
  )
}

/** Takes a card out of the cached feed (« Pas intéressé »). */
export function removeFeedCard(queryClient: QueryClient, articleId: string) {
  updateFeedPages(queryClient, (list) => list.filter((item) => item.articleId !== articleId))
}

/** Drops the served feed and its position, so the next articles reflect new topics. */
export function resetFeed(queryClient: QueryClient) {
  queryClient.removeQueries({ queryKey: queryKeys.feed })
  feedPosition.clear()
}

function patchHistorySaved(queryClient: QueryClient, articleId: string, saved: boolean) {
  queryClient.setQueryData<InfiniteData<HistoryPage>>(queryKeys.history, (data) =>
    data && {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        items: page.items?.map((item) => (item.article?.id === articleId ? { ...item, saved } : item)),
      })),
    },
  )
}

function removeFromSaved(queryClient: QueryClient, articleId: string) {
  queryClient.setQueryData<InfiniteData<SavedPage>>(queryKeys.saved, (data) =>
    data && {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        items: page.items?.filter((item) => item.article?.id !== articleId),
      })),
    },
  )
}

/** Unsaved from Sauvegardés: leaves the list, and the feed and history show it unsaved. */
export function applyUnsaveFromSaved(queryClient: QueryClient, articleId: string) {
  removeFromSaved(queryClient, articleId)
  patchFeedCard(queryClient, articleId, { saved: false })
  patchHistorySaved(queryClient, articleId, false)
}

/** Saved or unsaved from the history: the history and feed change at once, the saved list is fetched again. */
export function applySaveFromHistory(queryClient: QueryClient, articleId: string, saved: boolean) {
  patchHistorySaved(queryClient, articleId, saved)
  patchFeedCard(queryClient, articleId, { saved })
  void queryClient.invalidateQueries({ queryKey: queryKeys.saved })
}
