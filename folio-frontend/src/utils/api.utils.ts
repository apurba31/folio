import axios from 'axios'
import type { ApiError } from '../types/api'

/**
 * Extract a human-readable error message from an unknown error.
 * Attempts to parse RFC 7807 `ApiError.detail` from Axios responses first,
 * then falls back to `error.message` or a generic string.
 */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiError>(error)) {
    const detail = error.response?.data?.detail
    if (detail) return detail

    const title = error.response?.data?.title
    if (title) return title

    return error.message ?? 'Request failed'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'An unexpected error occurred'
}

/**
 * Check whether `error` is an Axios HTTP error whose status code
 * is included in the provided `statuses` array.
 */
export function isHttpError(error: unknown, statuses: number[]): boolean {
  if (!axios.isAxiosError(error)) return false
  const status = error.response?.status
  return typeof status === 'number' && statuses.includes(status)
}

/**
 * Format an integer cent amount as a dollar string (e.g. 25 → "$0.25").
 */
export function formatCents(cents: number): string {
  const dollars = (cents / 100).toFixed(2)
  return `$${dollars}`
}
