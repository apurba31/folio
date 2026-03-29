import { useQuery } from '@tanstack/react-query'
import { getGenres } from '../../api/genres.api'
import { queryKeys } from './queryKeys'

/** All genres. 2-hour staleTime — genres rarely change. */
export function useGenres() {
  return useQuery({
    queryKey: queryKeys.genres.all,
    queryFn: getGenres,
    staleTime: 2 * 60 * 60 * 1000,
  })
}
