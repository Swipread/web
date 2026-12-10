import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from '../../../api/client'
import { queryKeys } from '../../../api/queryKeys'

/** Dashboard figures; administrators are left out of every figure except `readers.admins`. */
export function useAdminStats() {
  return useQuery({
    queryKey: queryKeys.adminStats,
    queryFn: ({ signal }) => unwrap(api.GET('/v1/admin/stats', { signal })),
  })
}

/** Health of the pipeline: ingestion, feed served by the recommendations, mail queue. */
export function useAdminStatus() {
  return useQuery({
    queryKey: queryKeys.adminStatus,
    queryFn: ({ signal }) => unwrap(api.GET('/v1/admin/status', { signal })),
  })
}
