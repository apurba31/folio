import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { checkoutBook, returnBook } from '../../api/loans.api'
import { queryKeys } from '../queries/queryKeys'

/** Check out a book. Invalidates loans + book detail on success. */
export function useCheckoutBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (bookId: string) => checkoutBook(bookId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.loans.my })
      qc.invalidateQueries({
        queryKey: queryKeys.books.detail(data.book.id),
      })
      toast.success('Book checked out! Due in 14 days.')
    },
  })
}

/** Return a book. Invalidates loans + book detail on success. */
export function useReturnBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (loanId: string) => returnBook(loanId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.loans.my })
      qc.invalidateQueries({
        queryKey: queryKeys.books.detail(data.book.id),
      })
      toast.success('Book returned successfully.')
    },
  })
}
