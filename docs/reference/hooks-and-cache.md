# Hooks and cache

All server state lives in one TanStack Query client (`src/api/queryClient.ts`: queries retry once, no refetch on window focus; mutations never retry). This page maps every query key to the hooks that read and change it.

Keys are declared once, in `src/api/queryKeys.ts`. Updates that touch several article lists (feed, saved, history) are shared functions in `src/api/articleCache.ts`, so no feature edits another feature's cache.

## Query keys

| Key | Hook | Endpoint | Kind | Notes |
| --- | --- | --- | --- | --- |
| `['me']` | `useMe` | `GET /v1/me` | query | `staleTime` 5 min. Read by the guards, the tab bar (admin tab) and the profile |
| `['topics']` | `useTopics` | `GET /v1/topics` | query | Topics offered to readers |
| `['feed']` | `useFeed` | `GET /v1/feed` | infinite | `staleTime: Infinity`, `gcTime` 30 min, page param is a counter |
| `['saved']` | `useSaved` | `GET /v1/me/saved` | infinite | Cursor pagination, 20 per page, flushes events first |
| `['history']` | `useHistory` | `GET /v1/me/history` | infinite | Cursor pagination, 20 per page, flushes events first |
| `['admin', 'stats']` | `useAdminStats` | `GET /v1/admin/stats` | query | Dashboard figures |
| `['admin', 'status']` | `useAdminStatus` | `GET /v1/admin/status` | query | Dashboard health |
| `['admin', 'users', q]` | `useReaders` | `GET /v1/admin/users` | infinite | One cache per search, 50 per page, the previous list kept while a search loads |
| `['admin', 'sources']` | `useSources` | `GET /v1/admin/sources` | query | Sorted by name |
| `['admin', 'topics']` | `useAdminTopics` | `GET /v1/admin/topics` | query | Sorted by label, with counts |

## Who changes what

| Action | Hook | Cache effect |
| --- | --- | --- |
| Log in, sign up | `useLogin`, `useRegister` | Saves the session; queries load on the next screen |
| Log out | `useLogout` | `queryClient.clear()` |
| Edit display name | `useUpdateProfile` | `setQueryData(['me'], response)` |
| Save topics | `useUpdateTopics` | Writes `topics` into `['me']`, then `resetFeed`: **removes** `['feed']` and clears the feed position |
| Delete account | `useDeleteAccount` | `queryClient.clear()` |
| Like / save / hide in the feed | `useFeed().updateCard` / `removeCard` | `patchFeedCard` / `removeFeedCard` on the cached feed pages (events are sent by `tracker`) |
| Remove from saved | `useUnsave` | `applyUnsaveFromSaved`: removes the item from `['saved']`, patches `saved: false` in `['feed']` and `['history']` |
| Save / unsave from the history | `useHistorySave` | `applySaveFromHistory`: patches `['history']` and `['feed']`, invalidates `['saved']` |
| Add a source | `useCreateSource` | Inserts into `['admin', 'sources']`, sorted |
| Activate / deactivate a source | `useSetSourceActive` | Replaces the source in `['admin', 'sources']` |
| Change a source's topics | `useSetSourceTopics` | Replaces the source in `['admin', 'sources']` |
| Delete a source | `useDeleteSource` | Removes it from `['admin', 'sources']` |
| Change an account's role | `useSetReaderRole` | Replaces it in every `['admin', 'users', …]`, invalidates `['admin', 'stats']` |
| Delete an account | `useDeleteReader` | Removes it from every `['admin', 'users', …]`, invalidates `['admin', 'stats']` |
| Create a topic | `useCreateTopic` | Inserts into `['admin', 'topics']`, **invalidates** `['topics']` and `['me']` |
| Rename a topic | `useRenameTopic` | Replaces and re-sorts in `['admin', 'topics']`, invalidates `['topics']` and `['me']` |
| Session ends (401) | unauthorized handler | `queryClient.clear()` |

Prefer writing the response into the cache when the API returns the new state; invalidate only data that other screens derive from it.

## Non-query hooks

| Hook | Where | Purpose |
| --- | --- | --- |
| `useSession` | auth | Current session from `src/lib/session.ts` |
| `useTopicSelection` | ui/topics | Local topic selection seeded from the profile |
| `useActiveIndex` | ui/article | Index of the card on screen (IntersectionObserver, 60 %) |
| `useFeedKeyboard` | feed | Arrow and Page keys |
| `useFeedTracking` | tracking | Impression, view, open/read events of the feed |
| `useShare` | ui/share | Share sheet or clipboard, with toasts |
| `useToast` | ui | `show(message)` |

## Other client-side state

| Storage | Key | Content |
| --- | --- | --- |
| `localStorage` | `swipread.session` | Access token, user id, expiry |
| `sessionStorage` | `swipread.sessionId` | Tracking session id (`s_<uuid>`), one per tab |
| `sessionStorage` | `swipread.feed.articleId` | Card to reopen the feed on |
| Cookie (HttpOnly) | `swipread_refresh` | Refresh token, set and read by the API only |
| Memory | `tracker` queue | Pending events (lost if the tab crashes before a flush) |
