import { axiosInstance } from './axiosInstance'
import type { CreateReviewRequest, Review } from '../types/api'

/** Submit a review for a book. */
export async function addReview(
  bookId: string,
  req: CreateReviewRequest,
): Promise<Review> {
  const { data } = await axiosInstance.post<Review>(
    `/books/${bookId}/reviews`,
    req,
  )
  return data
}

/** Update an existing review. */
export async function updateReview(
  reviewId: string,
  req: CreateReviewRequest,
): Promise<Review> {
  const { data } = await axiosInstance.put<Review>(
    `/reviews/${reviewId}`,
    req,
  )
  return data
}

/** Delete a review by ID. */
export async function deleteReview(reviewId: string): Promise<void> {
  await axiosInstance.delete(`/reviews/${reviewId}`)
}

/** Flag a review for moderation. */
export async function flagReview(reviewId: string): Promise<void> {
  await axiosInstance.put(`/reviews/${reviewId}/flag`)
}
