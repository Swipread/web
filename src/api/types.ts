import type { components } from './schema'

/** Shorthand for generated schemas, e.g. `Schema<'FeedItem'>`. */
export type Schema<Name extends keyof components['schemas']> = components['schemas'][Name]

/** A feed item whose reaction state is always set, then updated locally as the reader acts. */
export type FeedCard = Schema<'FeedItem'> & { articleId: string; liked: boolean; saved: boolean }
