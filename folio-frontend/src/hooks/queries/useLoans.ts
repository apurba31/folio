import { useQuery } from '@tanstack/react-query'
import { getMyLoans, getOverdueLoans } from '../../api/loans.api'
import { queryKeys } from './queryKeys'

/** Current user's active loans. Refetches every 60 s to keep urgency fresh. */
export function useMyLoans() {
  return useQuery({
    queryKey: queryKeys.loans.my,
    queryFn: getMyLoans,
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  })
}

/** Paginated overdue loans (admin view). */
export function useOverdueLoans(page: number) {
  return useQuery({
    queryKey: queryKeys.loans.overdue(page),
    queryFn: () => getOverdueLoans(page),
  })
}
