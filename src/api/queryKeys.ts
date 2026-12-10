/** Every TanStack Query key of the app, so no feature needs another feature to reach a cache. */
export const queryKeys = {
  me: ['me'],
  topics: ['topics'],
  feed: ['feed'],
  saved: ['saved'],
  history: ['history'],
  adminStats: ['admin', 'stats'],
  adminStatus: ['admin', 'status'],
  /** Prefix: each search is cached under `[...readers, query]`. */
  adminReaders: ['admin', 'users'],
  adminSources: ['admin', 'sources'],
  adminTopics: ['admin', 'topics'],
} as const
