# Administration

A dashboard of the readers' activity and the pipeline's health, the management of article sources and topics, and of the accounts, for accounts with the `ADMIN` role. Code: `src/features/admin/`, one subfolder per screen (`dashboard/`, `sources/`, `topics/`, `readers/`); `AdminLayout` and the shared `AdminTable.module.css` sit at its root.

On a fresh install there is no topic, so the first admin cannot finish onboarding: the administration stays reachable for admins without topics, and the onboarding's empty state links them to `/admin/themes`. Create the topics there, then pick yours.

## Access

- `RequireAdmin` reads `role` from the cached profile (`GET /v1/me`); readers are sent back to the feed. `/admin` opens the dashboard.
- The tab bar shows an « Admin » tab to admins only. It opens the section, and `AdminLayout` lists the pages (Tableau de bord, Sources, Thèmes, Lecteurs) in a sticky « Administration » column on the left, the current one an ink pill; on phones (768px and below) the column becomes one row of pills above the page, scrolling sideways when it overflows, scrolled so the current page's pill shows. The admin's main area is wider than the other pages (`--admin-max-width`, 1240px) to make room for the column.
- The API is the real gate: `/v1/admin/**` answers 403 to readers. The role is carried by the access token, and the API checks it against the account on every request: a token whose role changed answers 401 « Role changed », and the client renews it and replays the request (see [Backend integration](../backend-integration.md)). So a reader promoted while logged in reaches the administration at once, without logging in again. A demoted admin gets a 403 after the renewal and the page shows « Vous n'avez pas accès à cette page. ».

## Dashboard (`/admin`)

`DashboardPage` reads `GET /v1/admin/stats` (activity figures) and `GET /v1/admin/status` (pipeline health); either failing shows the error with « Réessayer », which reloads the one that failed. The subtitle says administrators are left out of the figures (the API excludes them) and when the figures were computed (`generatedAt`). Top to bottom:

1. **What needs attention.** « Tout fonctionne », or one red line per problem, with « Voir les sources » when the fix is there:

   | Condition (`/v1/admin/status`) | Line |
   | --- | --- |
   | `ingestion.failingSources` > 0 | « 2 sources en échec de lecture » |
   | `ingestion.sourcesWithoutTopics` > 0 | « 1 source active sans thème, donc non lue » |
   | `feedLast24Hours.shown` > 0 and `fromRecommendations` = 0 | « Aucun article du fil n'est venu des recommandations en 24 h »: the fallback feed served everything, so the recommendation service is not answering. Only 0 % is flagged, no arbitrary threshold |
   | `mail.failedLast7Days` > 0 | « 1 mail abandonné en 7 jours » |

2. **Period**: « 7 derniers jours » (default) or « 30 derniers jours », two `aria-pressed` pills, the current one ink. It picks `last7Days` or `last30Days` for every period figure below.
3. **Lecture**, three large figures: articles viewed, opened (with « 4 % des articles vus ») and read completely (with « 44 % des articles ouverts »). The API sends counts only; the page computes the rates, « – » when the base is 0.
4. **The reading curve** (`ReadingChart`): `daily`, opened and read per day over the last 30 days, whatever the period. Two 2px lines on one axis, « Ouverts » in ink and « Lus en entier » in the secondary text grey, named by a legend with line keys and their 30-day totals; a round top (1, 2 or 5 × 10ⁿ, at least 4), three hairline gridlines, dates at both ends and the middle (« Aujourd'hui » last). Hovering, touching or focusing it (then ← → Home End) moves a crosshair and shows the day with both values; « Afficher en tableau » shows the same figures as a table, today first. The width is measured with a `ResizeObserver`; `daily[].date` is a calendar day, read as UTC midnight so no time zone shifts it.
5. **Lecteurs** (registered, « dont N non vérifiés », new and active in the period) and **Réactions** (liked, saved, shared, « Pas intéressé »), as hairline rows: beside the reading on wide screens, below it under 1024px.
6. **Health in detail**, three blocks of rows: Ingestion (active sources, failing, without topics, last read, articles added in 24 h), Recommandations (articles shown in 24 h, share recommended in 24 h and in 7 days), Mails (waiting, with the oldest one's age, and given up in 7 days). Problem values are red.

Counts use `formatCount`, whose thousands separator is a full non-breaking space: `Intl` gives the narrow one (U+202F), which Schibsted Grotesk draws almost without width. Timestamps the API has not (never read, no mail waiting) are absent from the JSON, not `null`.

## Sources (`/admin/sources`)

**Table**, four columns on the paper ground, rows separated by hairlines: the source (name, feed URL, then language · licence, the licence left out when empty), its topics in their order (« Sans thème : non lue » in red when a source has none, since the ingestion skips it), its state, and the text actions « Désactiver » or « Activer », « Modifier les thèmes » and « Supprimer ». Each action is labelled with the source name for screen readers (« Modifier les thèmes de <name> »). On wide screens the table has fixed columns (the source column takes the free width, its feed address ellipsed with the full one in `title` only if it still does not fit) and the three actions are stacked at the end of their cell. Below 1180px each source becomes a stacked block with its actions in a row.

The state shows « Active » with a filled ink dot or « Inactive » with a ring (the whole row then in secondary text) and, below, the ingestion's last read of the feed:

| API fields | Shown |
| --- | --- |
| `lastError` | « Lecture en échec : <message> », in red, translated by `feedReadMessage` like the feed check below (plus `Ingestion failed` → « La lecture a échoué. ») |
| `lastFetchedAt` | « Lue il y a 5 min », « Lue hier »… (`formatRelativeDate`) |
| neither | « Jamais lue » |

A last line says what the source brought in the last 7 days (`articleStats`): « 38 articles en 7 j, dont 3 courts et 1 sans page lisible » (short = under 150 words on its page: videos, live pages, briefs; « sans page lisible » = counted on its feed summary only), or « Aucun article en 7 j, dernier le 19 nov. », or « Aucun article ».

The API omits both fields when they are empty, and the types mark `topics` as optional: the screen reads `topics ?? []`.

**Add a source**: « Ajouter une source » (a secondary button: the form's « Vérifier et ajouter » is the page's one primary) focuses the « Nouvelle source » form below the table.

| Field | Rule (`sourceSchema`) |
| --- | --- |
| Nom | Required, ≤ 100 characters |
| URL du site | Required, `http` or `https`, ≤ 2048 characters |
| URL du flux | Same rules; the API downloads it and checks it is an RSS or Atom feed with articles |
| Langue | Two-letter code, sent in lowercase (default `fr`) |
| Licence | Optional, ≤ 200 characters |
| Thèmes | 1 to 3 (`SOURCE_TOPICS_MAX`), in the order they are picked: « Choisissez au moins un thème. » |

**Topics of a source.** `SourceTopicsPicker` lists the topics of the administration (`useAdminTopics`) as `Chip` toggles. Picking one appends it; each picked chip turns ink and shows its rank in place of the check mark, its accessible name says it (« Culture, thème 2 ») and a summary read by screen readers only repeats the order (« 1. Environnement · 2. Culture », `aria-live`). In the « Modifier les thèmes » dialog the « Thèmes » label is hidden too (`hideLabel`), since the title says it, and « Enregistrer » stays the pale secondary until the selection differs from the saved one. Once three are picked the others are disabled. The order matters: the ingestion gives the source's articles these topics with decreasing confidence, so the first one is their main topic for the recommender. With no topic at all, the picker links to « Créer les thèmes » (`/admin/themes`).

« Vérifier et ajouter » shows « Vérification du flux… » while the API downloads and checks the feed, which can take several seconds (5 s to connect and 10 s to answer, per request, redirects included). Errors:

| API answer | Shown on the feed URL field |
| --- | --- |
| 409 | « Une source utilise déjà ce flux. » |
| 422 `Feed is unreachable` | « Le flux est injoignable. » |
| 422 `Feed answered HTTP 404` | « Le flux a répondu par une erreur HTTP 404. » |
| 422 `Not a valid RSS or Atom feed` | « Ce n'est pas un flux RSS ou Atom valide. » |
| 422 `Feed has no articles` | « Le flux ne contient aucun article. » |
| 422 `Feed address is not allowed` | « Adresse refusée : seuls les flux publics en http ou https (ports 80 et 443) sont acceptés. » |
| 422 `Feed redirects too many times` | « Le flux redirige trop de fois. » |
| 422 `Feed is larger than 5 MB` | « Le flux dépasse 5 Mo. » |
| 422, unknown detail | « Le flux n'a pas pu être vérifié : <detail> » |
| 400 `Unknown topic ids: […]` | On the topics: « Un des thèmes choisis n'existe plus : choisissez-les à nouveau. », and the topic list is reloaded |

The translations live in `sources/feedProblem.ts`; keep them in sync with the API's documented details.

**Activate / deactivate**: `PATCH /v1/admin/sources/{id}` with `{ active }`, then a toast. Inactive sources are skipped by ingestion and no longer feed the feed (recommender and fallback feed); their articles stay in saved lists and history.

**Change the topics**: « Thèmes » opens a dialog with the picker, preselected with the source's topics in their order. « Enregistrer » sends `PATCH /v1/admin/sources/{id}` with `{ topicIds }` (the API accepts a partial update), replaces the source in the cache and shows « Thèmes de « <name> » enregistrés ». An empty selection shows « Choisissez au moins un thème. » without calling the API. The articles already ingested keep their topics; the dialog says so.

**Delete**: a confirmation dialog, then `DELETE /v1/admin/sources/{id}`. A source that already has articles cannot be deleted (409): deleting its articles would erase readers' saved lists and history. The dialog then explains it and offers « Désactiver la source » instead.

## Topics (`/admin/themes`)

- **Create**: « Nouveau thème » + « Créer le thème ». Rule `topicSchema`: 1–50 characters with at least one letter or digit. A 409 means a topic with the same slug exists: the API derives the slug from the label without accents or case (« Jeux Vidéo » and « jeux video » collide).
- **Table**: name, number of articles, number of interested readers (formatted « 1 284 », right-aligned), « Renommer ». Below 600px a row puts the name and « Renommer » on one line and the counts with their words (« 412 articles · 3 lecteurs intéressés ») under it.
- **Rename in place**: the row becomes one line with the field (selected text, focus), « Enregistrer » (the pale secondary until the name changes) and « Annuler »; Enter saves, Escape cancels, focus returns to « Renommer ». Only the label changes; the slug, used by the recommendation service, never does.
- Creating or renaming invalidates the readers' topic list (`['topics']`) and the profile (`['me']`), so the change shows up at once in onboarding and in the profile.

## Lecteurs (`/admin/lecteurs`)

Every account, newest first (`GET /v1/admin/users`, 50 per page, « Charger plus » for the next one with `nextCursor`).

- **Search**: « Rechercher un compte » (a search field) sends `q` once typing pauses for 300 ms, so each keystroke does not fire a request; the API searches the email and the display name, case ignored. While the new search loads the previous list stays, dimmed (`placeholderData: keepPreviousData`). No match: « Aucun compte ne correspond à « … » ».
- **Table**, like the sources': the account (display name, or the email when there is none, then the email and « Membre depuis novembre 2026 »), the role (« Lecteur » or « Administrateur », with « Email non vérifié » below when so), the activity (« Actif il y a 2 h », « Actif le 22 nov. » or « Jamais actif », from the latest event, and « 42 articles ouverts ») and the text actions. Below 1000px each account becomes a stacked block. What the person read or liked is not shown: the API does not send it.
- **Your own account** is marked « (vous) » and has no action, « Votre compte » in their place: the API refuses to change one's own role or delete one's own account (409), so at least one administrator always remains; one's own account is deleted from the profile.
- **Role**: « Nommer administrateur » or « Retirer l'accès admin » opens a confirmation, then `PATCH /v1/admin/users/{id}` with `{ role }`, the row updated in place and a toast « Rôle de « … » : administrateur ». The change applies from the account's next request.
- **Delete**: « Supprimer » opens a destructive confirmation saying the account, its topics, saved list and history are erased and that a mail tells the person; then `DELETE /v1/admin/users/{id}`, the row removed, « Compte supprimé ».
- An account deleted meanwhile (404 on either action) leaves the list, the dialog closes and a toast says « Ce compte n'existe plus ». Both actions refresh the dashboard figures, which leave administrators out.

## Hooks

| Hook | Query key / endpoint |
| --- | --- |
| `useAdminStats()` | `['admin', 'stats']`, `GET /v1/admin/stats` |
| `useAdminStatus()` | `['admin', 'status']`, `GET /v1/admin/status` |
| `useReaders(q)` | `['admin', 'users', q]`, `GET /v1/admin/users` (infinite, 50 per page) |
| `useSetReaderRole()` | `PATCH /v1/admin/users/{id}` with `{ role }`; replaces the account in every cached search, invalidates `['admin', 'stats']` |
| `useDeleteReader()` | `DELETE /v1/admin/users/{id}`; removes it from every cached search, invalidates `['admin', 'stats']` |
| `useSources()` | `['admin', 'sources']`, `GET /v1/admin/sources` |
| `useCreateSource()` | `POST /v1/admin/sources`; inserts the result in the cache, sorted by name |
| `useSetSourceActive()` | `PATCH /v1/admin/sources/{id}` with `{ active }`; replaces the source in the cache |
| `useSetSourceTopics()` | `PATCH /v1/admin/sources/{id}` with `{ topicIds }`; replaces the source in the cache |
| `useDeleteSource()` | `DELETE /v1/admin/sources/{id}`; removes it from the cache |
| `useAdminTopics()` | `['admin', 'topics']`, `GET /v1/admin/topics` |
| `useCreateTopic()` | `POST /v1/admin/topics`; inserts sorted by label, invalidates `['topics']` and `['me']` |
| `useRenameTopic()` | `PATCH /v1/admin/topics/{id}`; replaces and re-sorts, invalidates `['topics']` and `['me']` |

## Tests

`features/admin/admin.test.tsx` (guard, navigation, dashboard at `/admin`, 403), `dashboard/dashboard.test.tsx` (7-day figures and rates, 30-day switch, problems first with the link to the sources, retry, curve read with the arrow keys, table view), `sources/sources.test.tsx` (list with topics, last read and articles of the last 7 days, quiet source and pageless articles, source without topics never read, empty state, retry, deactivate, header button focus, add after the feed check with ordered topics, validation, unknown topic (400), 422 and 409, topics changed in a new order, at least one and at most three topics, link when no topic exists, delete, 409 on delete offering deactivation), `readers/readers.test.tsx` (accounts with role and activity, no action on one's own, search sent once typing pauses and its empty result, next page, promote and demote after confirmation, delete, 404 meanwhile, retry, empty list), `topics/adminTopics.test.tsx` (counts, empty state, retry, create and refresh reader topics, 409, letter-or-digit rule, rename, Escape, conflict on rename), `sources/feedProblem.test.ts` (feed check and last read messages).
