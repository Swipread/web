# Feed (« Pour vous »)

The home screen: recommended articles, one card per screen. Code: `src/features/feed/` (page, query, keyboard), `src/ui/article/` (the card, shared with the landing demo).

## Anatomy

The feed is immersive: on `/`, `AppLayout` drops the main area's padding (`main[data-immersive]`) and the page fills the window, minus the notice banner (`--notice-height`) and, on mobile, the tab bar. The look follows the « Ambiance » direction ([design.md](../design.md)).

```text
FeedPage
├── AmbientField   the current article's image, blurred and veiled, behind everything (aria-hidden)
├── top bar        BrandSymbol lit by the current article + « Swipread », « Pour vous » (h1), keyboard hint (desktop)
└── scroller (role="feed", scroll-snap)
    ├── article[data-index=0]  ArticleCard (with ArticleActions inside)
    ├── article[data-index=1]  …
    └── end slide[data-index=n]  spinner | « Vous êtes à jour » | error + « Réessayer »
```

- **`AmbientField`**: one layer per article for the current card and its neighbours (so a swipe crossfades, `--duration-ambient`, instead of popping): the image with `--ambient-filter`, or the topic's gradient (`topicField.ts`, `--topic-<slug>`, neutral for other topics) when there is no image or it failed. A neutral base layer and the `--ambient-veil` sit under and over them; the veil caps the contrast whatever the image.
- **`ArticleCard`**: a reading column (max `--feed-column-width`): the 16:9 photo (eager for the first card, lazy afterwards, `referrerPolicy="no-referrer"`), which settles from 96 % when its card becomes current; a meta line in two groups that wrap as wholes (source · topic, then relative date · reading time, the latter left out when `wordCountFromSummary` is true); the title (never rewritten, scaled with the feed's height); the summary; a chip saying why the article is here (`reasonLabel`); the actions; and « Lire l'article chez <publisher> », which opens the source's page in a new tab; the publisher is the source name without its section (`publisherName`: « Le Figaro – Actualités » gives « Le Figaro », and a spaced « - », « — » or « · » works the same), so the button holds on one line. Without an image (or when it fails to load, tracked in `FeedPage`), the photo slot disappears and the title grows, unless it is longer than 80 characters (`data-long`), which keeps a regular size. The card sizes itself on the feed's own height, not the window's: the scroller is a size container, so the title uses `cqh` units and the short-screen rules are container queries (below 720 px: tighter rhythm, two summary lines; below 620 px: no summary, a smaller photo floor, titles clamped at six lines). A notice above the feed (`--notice-height`) therefore tightens the card instead of pushing the read button under the tab bar. On short feeds the photo gives way first (cropped, never squashed), then the summary. When the feed itself is at least 1024 px wide and landscape (aspect ratio ≥ 5:4, a container query on the scroller, so a feed shown in a smaller frame keeps one column) the card is a two-column grid (photo left at 1.2 fr, text right at 1 fr, centred vertically, within `--feed-wide-width`, 1240 px; the actions grouped at the start) with a larger title (`clamp(1.75rem, min(2.4vw, 4.6cqh), 2.25rem)`); a card without an image keeps the single column.
- **`ArticleActions`**: four round `IconButton`s (`variant="ambient"`), named by `aria-label` and `title`: « J'aime » (`aria-pressed`), « Sauvegarder » (`aria-pressed`), « Partager », « Pas intéressé ». A pressed toggle turns to ink.
- **Reason chip** (`reasonLabel.ts`), from the item's `reason`: `similar` « Proche de vos lectures », `onboarding` and `fallback` (both drawn from the reader's topics) « D'après vos centres d'intérêt », `explore` « Pour découvrir autre chose »; any other value shows no chip.
- Each `article` is focusable (`tabIndex=-1`), labelled by its title, and carries `aria-posinset` / `aria-setsize` (`-1` while more pages may come).

## Data

`useFeed()` wraps an infinite query on `['feed']`:

- `GET /v1/feed` with `X-Session-Id` and `X-Device`. There is no cursor: every call consumes the next articles of the reader's stock on the server, so the page parameter is just a counter.
- `getNextPageParam` stops when a page comes back empty (« Vous êtes à jour »).
- `staleTime: Infinity` and `gcTime` 30 min: refetching would replace pages already read by new articles.
- Cards are normalised into `FeedCard` (`articleId`, `liked`, `saved` always set) and deduplicated by `articleId`.
- `updateCard(articleId, patch)` and `removeCard(articleId)` edit the cached pages; they call `patchFeedCard` and `removeFeedCard` from `src/api/articleCache.ts`, which the saved list and the history also use when an article is saved or unsaved there.

## Behaviour

| Concern | Implementation |
| --- | --- |
| Current card | `useActiveIndex`: an `IntersectionObserver` on the scroller with a 60 % threshold reports the `data-index` of the visible slide |
| Keyboard | `useFeedKeyboard`: ↓ / Page Down next, ↑ / Page Up previous; ignored with modifier keys or while typing in a field. A pending target index lets repeated presses keep going during a smooth scroll |
| Motion | `scrollIntoView({ behavior: 'smooth' })`, `auto` when `prefers-reduced-motion` is set |
| Prefetch | When three cards or fewer remain below the current one, the next page is requested (unless one is in flight or the last one failed) |
| Position memory | The current `articleId` goes to `sessionStorage['swipread.feed.articleId']`; on mount the feed scrolls back to it. Cleared when topics change |
| Like / save | Optimistic: the event is queued and the cached card patched at once. There is no rollback: events are retried until the API accepts them |
| Share | See [Sharing](sharing.md); a `share` event is recorded only when something was actually shared |
| Not interested | The card leaves at once (`usePendingHides`) and focus moves to the card that took its place; a toast « Article retiré de votre fil » offers « Annuler » for five seconds, which puts the card back in its place and focuses it. The `hide` event and the removal from the cache happen only when the toast has run out (plus 300 ms, so a last-moment « Annuler » still counts), or at once when the tab is hidden, closed or the feed is left: the API has no event to take a hide back |
| Errors | First load: full-screen error with « Réessayer ». Next pages: the end slide shows the error and retries `fetchNextPage` |
| Empty | No card at all: « Votre fil est vide pour le moment » with a link to the profile's topics |

## Events

The feed is the main source of tracking events (`impression`, `view`, `open`, `read`, reactions). They are described in [Tracking](tracking.md).

## Tests

`features/feed/feed.test.tsx`: card content (source, date, reading time, none for a word count taken from the summary), the long-title mark, the reason chip, a photo that fails to load and context headers, prefetch before the end, arrow keys (and ignoring them while typing), hide with focus on the next card and its toast, « Annuler » putting the card back, like and save toggles, reaction state and topic from the API, position memory and restore, retry on error, empty feed, end of feed. `ui/article/reasonLabel.test.ts` covers every reason, `ui/article/publisherName.test.ts` the section dropped from the read button, `usePendingHides.test.ts` the delayed hide (sent when the toast runs out or the feed is left, never after an undo). Tracking from the feed is covered by `features/tracking/feedTracking.test.tsx`.
