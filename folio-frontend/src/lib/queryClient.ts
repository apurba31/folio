import { QueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getErrorMessage, isHttpError } from '../utils/http.utils'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: (count, error) => {
        return count < 1 && !isHttpError(error, [401, 403, 404])
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      onError: (error) => {
        toast.error(getErrorMessage(error))
      },
    },
  },
})
