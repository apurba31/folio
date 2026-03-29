import { useQuery } from '@tanstack/react-query'
import { getAdminStats } from '../../api/admin.api'
import { queryKeys } from './queryKeys'

/** Admin dashboard aggregate statistics. */
export function useAdminStats() {
  return useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: getAdminStats,
    staleTime: 5 * 60 * 1000,
  })
}
