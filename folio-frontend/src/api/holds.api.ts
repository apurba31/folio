import { axiosInstance } from './axiosInstance'
import { extractPageContent } from './pageContent'
import type { Hold, PaginatedResponse } from '../types/api'

/** Place a hold on a book. */
export async function placeHold(bookId: string): Promise<Hold> {
  const { data } = await axiosInstance.post<Hold>('/holds', { bookId })
  return data
}

/** Cancel an existing hold. */
export async function cancelHold(holdId: string): Promise<void> {
  await axiosInstance.delete(`/holds/${holdId}`)
}

/** Fetch all holds for the current user. */
export async function getMyHolds(): Promise<Hold[]> {
  const { data } = await axiosInstance.get<PaginatedResponse<Hold>>('/holds/my')
  return extractPageContent<Hold>(data)
}
