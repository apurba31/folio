import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  createList,
  updateList,
  deleteList,
  addBookToList,
  removeBookFromList,
  reorderBooks,
} from '../../api/readingLists.api'
import { queryKeys } from '../queries/queryKeys'
import type {
  CreateReadingListRequest,
  ReorderReadingListRequest,
} from '../../types/api'

/** Create a new reading list. */
export function useCreateList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: CreateReadingListRequest) => createList(req),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.readingLists.my })
      toast.success('Reading list created!')
    },
  })
}

/** Update a reading list's metadata. */
export function useUpdateList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: Partial<CreateReadingListRequest>
    }) => updateList(id, data),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.readingLists.my })
      qc.invalidateQueries({
        queryKey: queryKeys.readingLists.detail(variables.id),
      })
    },
  })
}

/** Delete a reading list. */
export function useDeleteList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteList(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.readingLists.my })
      toast.success('Reading list deleted.')
    },
  })
}

/** Add a book to a reading list. */
export function useAddBookToList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ listId, bookId }: { listId: string; bookId: string }) =>
      addBookToList(listId, bookId),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: queryKeys.readingLists.detail(variables.listId),
      })
      qc.invalidateQueries({ queryKey: queryKeys.readingLists.my })
      toast.success('Book added to list!')
    },
  })
}

/** Remove a book from a reading list. */
export function useRemoveBookFromList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ listId, bookId }: { listId: string; bookId: string }) =>
      removeBookFromList(listId, bookId),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: queryKeys.readingLists.detail(variables.listId),
      })
      qc.invalidateQueries({ queryKey: queryKeys.readingLists.my })
    },
  })
}

/** Reorder books within a reading list. */
export function useReorderBooks() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      listId,
      req,
    }: {
      listId: string
      req: ReorderReadingListRequest
    }) => reorderBooks(listId, req),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: queryKeys.readingLists.detail(variables.listId),
      })
    },
  })
}
