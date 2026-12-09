import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import { api, unwrap } from '../../api/client'
import type { Schema } from '../../api/types'

type Account = Schema<'AdminUserResponse'>
type AccountsPage = Schema<'AdminUsersPageResponse'>

export const readersQueryKey = ['admin', 'users'] as const
const PAGE_SIZE = 50
// The dashboard leaves administrators out of its figures: a role change or a deletion moves them.
const statsQueryKey = ['admin', 'stats'] as const

/** Accounts, newest first; `query` searches the email and the display name (the API ignores case). */
export function useReaders(query: string) {
  return useInfiniteQuery({
    queryKey: [...readersQueryKey, query],
    queryFn: ({ pageParam, signal }) =>
      unwrap(
        api.GET('/v1/admin/users', {
          params: { query: { q: query || undefined, cursor: pageParam, limit: PAGE_SIZE } },
          signal,
        }),
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
    // While a new search loads, the previous list stays in place rather than a spinner.
    placeholderData: keepPreviousData,
  })
}

/** Applies `change` to the account in every cached search. */
function patchAccounts(queryClient: QueryClient, change: (items: Account[]) => Account[]) {
  queryClient.setQueriesData<InfiniteData<AccountsPage>>({ queryKey: readersQueryKey }, (data) =>
    data && { ...data, pages: data.pages.map((page) => ({ ...page, items: change(page.items ?? []) })) },
  )
}

export function removeAccount(queryClient: QueryClient, id: string) {
  patchAccounts(queryClient, (items) => items.filter((account) => account.id !== id))
}

/** Promotes or demotes an account (never one's own: 409); it applies from the account's next request. */
export function useSetReaderRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: 'READER' | 'ADMIN' }) =>
      unwrap(api.PATCH('/v1/admin/users/{id}', { params: { path: { id } }, body: { role } })),
    onSuccess: (updated) => {
      patchAccounts(queryClient, (items) => items.map((account) => (account.id === updated.id ? updated : account)))
      void queryClient.invalidateQueries({ queryKey: statsQueryKey })
    },
  })
}

/** Deletes an account and its personal data (never one's own: 409); the API tells the person by mail. */
export function useDeleteReader() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => unwrap(api.DELETE('/v1/admin/users/{id}', { params: { path: { id } } })),
    onSuccess: (_, id) => {
      removeAccount(queryClient, id)
      void queryClient.invalidateQueries({ queryKey: statsQueryKey })
    },
  })
}
