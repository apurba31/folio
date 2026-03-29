import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  addReview,
  updateReview,
  deleteReview,
  flagReview,
} from '../../api/reviews.api'
import { queryKeys } from '../queries/queryKeys'
import type { CreateReviewRequest } from '../../types/api'

/** Submit a new review for a book. */
export function useAddReview(bookId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: CreateReviewRequest) => addReview(bookId, req),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.books.reviews(bookId) })
      qc.invalidateQueries({ queryKey: queryKeys.books.detail(bookId) })
      toast.success('Review submitted!')
    },
  })
}

/** Update an existing review. */
export function useUpdateReview(bookId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      reviewId,
      req,
    }: {
      reviewId: string
      req: CreateReviewRequest
    }) => updateReview(reviewId, req),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.books.reviews(bookId) })
      qc.invalidateQueries({ queryKey: queryKeys.books.detail(bookId) })
    },
  })
}

/** Delete a review. */
export function useDeleteReview(bookId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (reviewId: string) => deleteReview(reviewId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.books.reviews(bookId) })
      qc.invalidateQueries({ queryKey: queryKeys.books.detail(bookId) })
    },
  })
}

/** Flag a review for moderation. */
export function useFlagReview() {
  return useMutation({
    mutationFn: (reviewId: string) => flagReview(reviewId),
    onSuccess: () => {
      toast.success('Review flagged.')
    },
  })
}
