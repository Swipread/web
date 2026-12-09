import type { Schema } from '../api/types'

export const topics: Schema<'TopicResponse'>[] = [
  { id: 1, slug: 'technologie', label: 'Technologie' },
  { id: 2, slug: 'science', label: 'Science' },
  { id: 3, slug: 'culture', label: 'Culture' },
  { id: 4, slug: 'sport', label: 'Sport' },
  { id: 5, slug: 'environnement', label: 'Environnement' },
]

export const me: Schema<'MeResponse'> = {
  id: 'u_1',
  email: 'lea@exemple.fr',
  displayName: 'Léa',
  locale: 'fr-FR',
  createdAt: '2026-10-01T08:00:00Z',
  role: 'READER',
  emailVerified: true,
  topics: topics.slice(0, 3),
}

export const token: Schema<'TokenResponse'> = {
  accessToken: 'jwt-test',
  tokenType: 'Bearer',
  expiresIn: 3600,
  userId: 'u_1',
}

let articleSeq = 0

/** A feed item with a unique article id. */
export function feedItem(overrides: Partial<Schema<'FeedItem'>> = {}): Schema<'FeedItem'> {
  articleSeq += 1
  return {
    articleId: `a_${articleSeq}`,
    title: `Article ${articleSeq}`,
    summary: `Résumé de l'article ${articleSeq}.`,
    url: `https://source.example/articles/${articleSeq}`,
    imageUrl: `https://source.example/images/${articleSeq}.jpg`,
    author: 'Auteur',
    sourceName: 'Le Journal Tech',
    language: 'fr',
    wordCount: 1380,
    wordCountFromSummary: false,
    publishedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    topics: [topics[0]],
    liked: false,
    saved: false,
    requestId: 'r_1',
    reason: 'similar',
    position: articleSeq,
    ...overrides,
  }
}

export function feedPage(size = 10): Schema<'FeedResponse'> {
  return { items: Array.from({ length: size }, () => feedItem()) }
}

/** An article as listed in Sauvegardés and Historique. */
export function article(overrides: Partial<Schema<'ArticleResponse'>> = {}): Schema<'ArticleResponse'> {
  const { articleId, title, summary, url, imageUrl, author, sourceName, language, wordCount, wordCountFromSummary, publishedAt, topics } =
    feedItem()
  return {
    id: articleId,
    title,
    summary,
    url,
    imageUrl,
    author,
    sourceName,
    language,
    wordCount,
    wordCountFromSummary,
    publishedAt,
    topics,
    ...overrides,
  }
}

export function savedItem(overrides: Partial<Schema<'ArticleResponse'>> = {}, savedAt?: string) {
  return {
    article: article(overrides),
    savedAt: savedAt ?? new Date(Date.now() - 26 * 3_600_000).toISOString(),
    liked: false,
  } satisfies Schema<'SavedArticleResponse'>
}

export function historyItem(overrides: Partial<Schema<'ArticleResponse'>> = {}, readAt?: string) {
  return {
    article: article(overrides),
    readAt: readAt ?? new Date(Date.now() - 3_600_000).toISOString(),
    liked: false,
    saved: false,
  } satisfies Schema<'HistoryItemResponse'>
}

export const admin: Schema<'MeResponse'> = { ...me, id: 'u_admin', displayName: 'Admin', role: 'ADMIN' }

export const sources: Schema<'SourceResponse'>[] = [
  {
    id: 1,
    name: 'Le Journal Tech',
    siteUrl: 'https://journaltech.fr',
    feedUrl: 'https://journaltech.fr/rss',
    language: 'fr',
    license: 'Résumé + lien',
    active: true,
    topics: [
      { id: 1, slug: 'technologie', label: 'Technologie' },
      { id: 2, slug: 'science', label: 'Science' },
    ],
    lastFetchedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    articleStats: {
      last7Days: 38,
      shortLast7Days: 3,
      summaryOnlyLast7Days: 0,
      lastIngestedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    },
  },
  {
    id: 2,
    name: 'Sport Hebdo',
    siteUrl: 'https://sporthebdo.fr',
    feedUrl: 'https://sporthebdo.fr/rss',
    language: 'fr',
    active: false,
    topics: [{ id: 3, slug: 'culture', label: 'Culture' }],
    lastFetchedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    lastError: 'Feed answered HTTP 404',
    articleStats: { last7Days: 0, shortLast7Days: 0, summaryOnlyLast7Days: 0 },
  },
]

export const adminTopics: Schema<'AdminTopicResponse'>[] = [
  { id: 3, slug: 'culture', label: 'Culture', articleCount: 702, readerCount: 190 },
  { id: 2, slug: 'science', label: 'Science', articleCount: 956, readerCount: 248 },
  { id: 1, slug: 'technologie', label: 'Technologie', articleCount: 1284, readerCount: 312 },
]

const DAY = 86_400_000

export const adminStats: Schema<'AdminStatsResponse'> = {
  generatedAt: new Date().toISOString(),
  readers: { total: 1284, unverified: 37, admins: 2 },
  last7Days: { newReaders: 46, activeReaders: 412, viewed: 9830, opened: 361, read: 158, liked: 214, saved: 97, shared: 31, hidden: 188 },
  last30Days: { newReaders: 171, activeReaders: 903, viewed: 38420, opened: 1312, read: 562, liked: 802, saved: 344, shared: 118, hidden: 701 },
  daily: Array.from({ length: 30 }, (_, index) => ({
    date: new Date(Date.UTC(2026, 11, 9) - (29 - index) * DAY).toISOString().slice(0, 10),
    opened: 20 + index,
    read: 10 + index,
  })),
}

export const adminStatus: Schema<'AdminStatusResponse'> = {
  generatedAt: new Date().toISOString(),
  ingestion: {
    activeSources: 12,
    failingSources: 0,
    sourcesWithoutTopics: 0,
    lastReadAt: new Date(Date.now() - 14 * 60_000).toISOString(),
    articlesLast24Hours: 143,
  },
  feedLast24Hours: { shown: 1520, fromRecommendations: 1371 },
  feedLast7Days: { shown: 9830, fromRecommendations: 9012 },
  mail: { pending: 0, failedLast7Days: 0 },
}

export const readers: Schema<'AdminUserResponse'>[] = [
  {
    id: 'u_lea',
    email: 'lea.martin@example.test',
    displayName: 'Léa Martin',
    createdAt: '2026-11-02T09:00:00Z',
    role: 'READER',
    emailVerified: true,
    lastActiveAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    openedArticles: 42,
  },
  {
    id: 'u_sam',
    email: 'sam@example.test',
    createdAt: '2026-10-20T09:00:00Z',
    role: 'ADMIN',
    emailVerified: false,
    openedArticles: 0,
  },
  {
    id: 'u_admin',
    email: 'admin@example.test',
    displayName: 'Admin',
    createdAt: '2026-10-01T09:00:00Z',
    role: 'ADMIN',
    emailVerified: true,
    openedArticles: 1,
  },
]
