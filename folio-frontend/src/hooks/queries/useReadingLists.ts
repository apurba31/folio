import { useQuery } from '@tanstack/react-query'
import {
  getMyLists,
  getPublicLists,
  getListDetail,
} from '../../api/readingLists.api'
import { queryKeys } from './queryKeys'

/** Current user's reading lists. */
export function useMyReadingLists() {
  return useQuery({
    queryKey: queryKeys.readingLists.my,
    queryFn: getMyLists,
    staleTime: 5 * 60 * 1000,
  })
}

/** Paginated public reading lists. */
export function usePublicLists(page: number) {
  return useQuery({
    queryKey: queryKeys.readingLists.public(page),
    queryFn: () => getPublicLists(page),
    staleTime: 2 * 60 * 1000,
  })
}

/** Single reading list with its books. */
export function useReadingListDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.readingLists.detail(id),
    queryFn: () => getListDetail(id),
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  })
}
