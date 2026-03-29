import axios, { AxiosError } from 'axios'

interface ApiErrorPayload {
  message?: string
  error?: string
}

export const isHttpError = (error: unknown, statuses?: number[]): boolean => {
  if (!axios.isAxiosError(error)) {
    return false
  }
  const code = error.response?.status
  if (typeof code !== 'number') {
    return false
  }
  return statuses ? statuses.includes(code) : true
}

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const responseMessage =
      error.response?.data?.message ?? error.response?.data?.error
    return responseMessage ?? error.message ?? 'Request failed'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong'
}

export const getStatusCode = (error: unknown): number | null => {
  if (!axios.isAxiosError(error)) {
    return null
  }
  return error.response?.status ?? null
}

export type HttpError = AxiosError<ApiErrorPayload>
