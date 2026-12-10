import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { resetFeed } from '../../api/articleCache'
import { api, unwrap } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import type { Schema } from '../../api/types'

/** US3: at least 3 topics, also enforced by UpdateTopicsRequest. */
export const MIN_TOPICS = 3

export function useTopics() {
  return useQuery({
    queryKey: queryKeys.topics,
    queryFn: ({ signal }) => unwrap(api.GET('/v1/topics', { signal })),
  })
}

export function useUpdateTopics() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (topicIds: number[]) => unwrap(api.PUT('/v1/me/topics', { body: { topicIds } })),
    onSuccess: (topics) => {
      queryClient.setQueryData<Schema<'MeResponse'>>(queryKeys.me, (me) => me && { ...me, topics })
      // US4: the next articles must reflect the new topics.
      resetFeed(queryClient)
    },
  })
}
