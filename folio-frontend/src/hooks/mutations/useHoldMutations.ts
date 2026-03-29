import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { placeHold, cancelHold } from '../../api/holds.api'
import { queryKeys } from '../queries/queryKeys'

/** Place a hold on a book. */
export function usePlaceHold() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (bookId: string) => placeHold(bookId),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: queryKeys.holds.my })
      qc.invalidateQueries({
        queryKey: queryKeys.books.detail(data.book.id),
      })
      toast.success(`Hold placed! You're #${data.queuePosition} in queue.`)
    },
  })
}

/** Cancel a hold. */
export function useCancelHold() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (holdId: string) => cancelHold(holdId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.holds.my })
      toast.success('Hold cancelled.')
    },
  })
}
