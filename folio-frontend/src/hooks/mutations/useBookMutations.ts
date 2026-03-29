import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createBook,
  updateBook,
  deleteBook,
  uploadBookCover,
} from '../../api/books.api'
import { queryKeys } from '../queries/queryKeys'
import type { CreateBookRequest, UpdateBookRequest } from '../../types/api'

/** Create a new book and invalidate the book list cache. */
export function useCreateBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateBookRequest) => createBook(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.books.lists() })
    },
  })
}

/** Update a book and invalidate both its detail and the list cache. */
export function useUpdateBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateBookRequest }) =>
      updateBook(id, data),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: queryKeys.books.detail(variables.id),
      })
      qc.invalidateQueries({ queryKey: queryKeys.books.lists() })
    },
  })
}

/** Delete a book and invalidate the list cache. */
export function useDeleteBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteBook(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.books.lists() })
    },
  })
}

/** Upload a cover image and invalidate the book's detail cache. */
export function useUploadCover() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ bookId, file }: { bookId: string; file: File }) =>
      uploadBookCover(bookId, file),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: queryKeys.books.detail(variables.bookId),
      })
    },
  })
}
