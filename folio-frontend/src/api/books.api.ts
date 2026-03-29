import { axiosInstance } from './axiosInstance'
import { normalizePaginatedResponse } from './pageContent'
import type {
  BookDetail,
  BookSummary,
  CreateBookRequest,
  PaginatedResponse,
  Review,
  UpdateBookRequest,
} from '../types/api'
import type { BookSearchParams } from '../hooks/queries/queryKeys'

/** Spring Data `sort` query values: `property,direction` (not UI labels like `newest`). */
const BOOK_SORT_TO_SPRING: Record<string, string> = {
  newest: 'createdAt,desc',
  oldest: 'createdAt,asc',
  title: 'title,asc',
  // Backend list endpoint has no avgRating column sort yet; keep stable ordering.
  rating: 'createdAt,desc',
}

/** Search books with filtering, sorting, and pagination. */
export async function searchBooks(
  params: BookSearchParams,
): Promise<PaginatedResponse<BookSummary>> {
  const cleaned: Record<string, string> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') {
      continue
    }
    if (key === 'sort') {
      const springSort = BOOK_SORT_TO_SPRING[String(value)]
      if (springSort) {
        cleaned.sort = springSort
      }
      continue
    }
    cleaned[key] = String(value)
  }
  const { data } = await axiosInstance.get<PaginatedResponse<BookSummary>>(
    '/books',
    { params: cleaned },
  )
  return normalizePaginatedResponse<BookSummary>(data, params.size ?? 12)
}

/** Fetch a single book's full detail by ID. */
export async function getBookById(id: string): Promise<BookDetail> {
  const { data } = await axiosInstance.get<BookDetail>(`/books/${id}`)
  return data
}

/** Create a new book (admin/librarian). */
export async function createBook(
  req: CreateBookRequest,
): Promise<BookDetail> {
  const { data } = await axiosInstance.post<BookDetail>('/books', req)
  return data
}

/** Partially update an existing book. */
export async function updateBook(
  id: string,
  req: UpdateBookRequest,
): Promise<BookDetail> {
  const { data } = await axiosInstance.put<BookDetail>(`/books/${id}`, req)
  return data
}

/** Delete a book by ID. */
export async function deleteBook(id: string): Promise<void> {
  await axiosInstance.delete(`/books/${id}`)
}

/** Upload or replace a book's cover image. Returns the new presigned URL. */
export async function uploadBookCover(
  bookId: string,
  file: File,
): Promise<{ coverUrl: string }> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await axiosInstance.post<{ coverUrl: string }>(
    `/books/${bookId}/cover`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return data
}

/** Fetch paginated reviews for a book. */
export async function getBookReviews(
  bookId: string,
  page: number,
): Promise<PaginatedResponse<Review>> {
  const { data } = await axiosInstance.get<PaginatedResponse<Review>>(
    `/books/${bookId}/reviews`,
    { params: { page } },
  )
  return data
}
