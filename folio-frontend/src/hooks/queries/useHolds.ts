import { useQuery } from '@tanstack/react-query'
import { getMyHolds } from '../../api/holds.api'
import { queryKeys } from './queryKeys'

/** Current user's active holds. */
export function useMyHolds() {
  return useQuery({
    queryKey: queryKeys.holds.my,
    queryFn: getMyHolds,
    staleTime: 60 * 1000,
  })
}
