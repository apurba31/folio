import { axiosInstance } from './axiosInstance'
import type { Author, PaginatedResponse } from '../types/api'

/** Fetch paginated list of authors. */
export async function getAuthors(
  page?: number,
): Promise<PaginatedResponse<Author>> {
  const { data } = await axiosInstance.get<PaginatedResponse<Author>>(
    '/authors',
    { params: page !== undefined ? { page } : undefined },
  )
  return data
}

/** Fetch a single author by ID. */
export async function getAuthorById(id: string): Promise<Author> {
  const { data } = await axiosInstance.get<Author>(`/authors/${id}`)
  return data
}
