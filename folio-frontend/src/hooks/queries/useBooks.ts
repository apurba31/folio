import { useQuery } from '@tanstack/react-query'
import { searchBooks, getBookById, getBookReviews } from '../../api/books.api'
import { queryKeys, type BookSearchParams } from './queryKeys'

/** Paginated book search with filters. */
export function useBooks(params: BookSearchParams) {
  return useQuery({
    queryKey: queryKeys.books.list(params),
    queryFn: () => searchBooks(params),
  })
}

/** Single book detail. staleTime capped at 20 min for presigned cover URLs. */
export function useBookDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.books.detail(id),
    queryFn: () => getBookById(id),
    staleTime: 20 * 60 * 1000,
    enabled: !!id,
  })
}

/** Paginated reviews for a book. */
export function useBookReviews(bookId: string, page: number) {
  return useQuery({
    queryKey: queryKeys.books.reviewsPage(bookId, page),
    queryFn: () => getBookReviews(bookId, page),
    enabled: !!bookId,
  })
}
