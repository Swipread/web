# Endpoints used

Every API endpoint the frontend calls, and where. Request and response shapes are in the generated `src/api/schema.d.ts` and in the API repository's reference ([`docs/api.md`](https://github.com/Swipread/api/blob/main/docs/api.md)).

| Method | Path | Auth | Called from | Notes |
| --- | --- | --- | --- | --- |
| POST | `/v1/auth/register` | — | `useRegister` | Sets the refresh cookie |
| POST | `/v1/auth/login` | — | `useLogin` | Sets the refresh cookie |
| POST | `/v1/auth/refresh` | cookie | `refreshSession` (`src/api/refresh.ts`) | Plain `fetch` with `credentials: 'include'`, outside the typed client to avoid recursion |
| POST | `/v1/auth/logout` | cookie | `useLogout` | Not awaited |
| PUT | `/v1/auth/password` | bearer + cookie | `useChangePassword` | Signs out the other devices; field errors `WrongPassword`, `SamePassword` |
| POST | `/v1/auth/email/verify` | — | `useVerifyEmail` | Token of the mailed link; public, no `Authorization` |
| POST | `/v1/me/verification-email` | bearer | `useResendVerification` | 202; 409 already confirmed, 429 too soon |
| GET | `/v1/me` | bearer | `useMe` | Profile, role, `emailVerified`, topics |
| PATCH | `/v1/me` | bearer | `useUpdateProfile` | `{ displayName }` |
| DELETE | `/v1/me` | bearer | `useDeleteAccount` | 204 |
| GET | `/v1/topics` | bearer | `useTopics` | |
| PUT | `/v1/me/topics` | bearer | `useUpdateTopics` | `{ topicIds }`, at least 3 |
| GET | `/v1/feed` | bearer | `useFeed` | Headers `X-Session-Id`, `X-Device`; up to 10 items per call |
| POST | `/v1/events` | bearer | `tracker` | `{ sessionId, events[≤100] }`, answers 202 with accepted and duplicate counts |
| GET | `/v1/me/saved` | bearer | `useSaved` | `cursor`, `limit=20` |
| GET | `/v1/me/history` | bearer | `useHistory` | `cursor`, `limit=20` |
| GET | `/v1/admin/stats` | admin | `useAdminStats` | Readers and activity over 7 and 30 days, opened/read per day; administrators left out |
| GET | `/v1/admin/status` | admin | `useAdminStatus` | Ingestion, share of the feed from the recommendations, mail queue |
| GET | `/v1/admin/sources` | admin | `useSources` | With `articleStats` (last 7 days) |
| POST | `/v1/admin/sources` | admin | `useCreateSource` | With `topicIds` (1 to 3, in order); the API checks the feed before saving |
| PATCH | `/v1/admin/sources/{id}` | admin | `useSetSourceActive`, `useSetSourceTopics` | `{ active }` or `{ topicIds }` (partial update) |
| DELETE | `/v1/admin/sources/{id}` | admin | `useDeleteSource` | 409 when the source has articles |
| GET | `/v1/admin/users` | admin | `useReaders` | `q`, `cursor`, `limit=50`; newest first |
| PATCH | `/v1/admin/users/{id}` | admin | `useSetReaderRole` | `{ role }`; 409 on one's own account |
| DELETE | `/v1/admin/users/{id}` | admin | `useDeleteReader` | 409 on one's own account; the API mails the person |
| GET | `/v1/admin/topics` | admin | `useAdminTopics` | With `articleCount` and `readerCount` |
| POST | `/v1/admin/topics` | admin | `useCreateTopic` | `{ label }` |
| PATCH | `/v1/admin/topics/{id}` | admin | `useRenameTopic` | `{ label }` |

"bearer" means the `Authorization: Bearer <access token>` header added by the client; "admin" means bearer with the `ADMIN` role; "cookie" means the `swipread_refresh` cookie, sent because the request uses `credentials: 'include'`.

Not used by the frontend: the API's OpenAPI spec (`/v3/api-docs`, read by `npm run gen:api`) and its actuator endpoints.
