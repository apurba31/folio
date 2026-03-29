import type { PaginatedResponse } from '../types/api'

/**
 * Extract items from a Spring `Page<T>` JSON body, or a bare array.
 * Never returns `undefined` (React Query v5 forbids `undefined` query data).
 */
export function extractPageContent<T>(payload: unknown): T[] {
  if (payload == null) {
    return []
  }
  if (Array.isArray(payload)) {
    return payload as T[]
  }
  const page = payload as PaginatedResponse<T>
  return Array.isArray(page.content) ? page.content : []
}

/** Normalize any server page-shaped payload into a full `PaginatedResponse`. */
export function normalizePaginatedResponse<T>(
  payload: unknown,
  defaultSize: number,
): PaginatedResponse<T> {
  const content = extractPageContent<T>(payload)
  const p =
    payload != null && typeof payload === 'object' && !Array.isArray(payload)
      ? (payload as PaginatedResponse<T> & { page?: number })
      : ({} as PaginatedResponse<T> & { page?: number })

  const totalElements =
    typeof p.totalElements === 'number' ? p.totalElements : content.length
  const size = typeof p.size === 'number' ? p.size : defaultSize
  const totalPages =
    typeof p.totalPages === 'number'
      ? p.totalPages
      : totalElements === 0
        ? 0
        : size > 0
          ? Math.max(1, Math.ceil(totalElements / size))
          : 1

  const pageIndex =
    typeof p.number === 'number'
      ? p.number
      : typeof p.page === 'number'
        ? p.page
        : 0

  return {
    content,
    totalElements,
    totalPages,
    size,
    number: pageIndex,
    first: p.first ?? true,
    last: p.last ?? true,
  }
}
