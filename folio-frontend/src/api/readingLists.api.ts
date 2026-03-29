import { axiosInstance } from './axiosInstance'
import { extractPageContent } from './pageContent'
import type {
  CreateReadingListRequest,
  PaginatedResponse,
  ReadingList,
  ReadingListBook,
  ReadingListDetail,
  ReorderReadingListRequest,
} from '../types/api'

/** Create a new reading list. */
export async function createList(
  req: CreateReadingListRequest,
): Promise<ReadingList> {
  const { data } = await axiosInstance.post<ReadingList>(
    '/reading-lists',
    req,
  )
  return data
}

/** Update an existing reading list's metadata. */
export async function updateList(
  id: string,
  req: Partial<CreateReadingListRequest>,
): Promise<ReadingList> {
  const { data } = await axiosInstance.put<ReadingList>(
    `/reading-lists/${id}`,
    req,
  )
  return data
}

/** Delete a reading list. */
export async function deleteList(id: string): Promise<void> {
  await axiosInstance.delete(`/reading-lists/${id}`)
}

/** Fetch all reading lists owned by the current user. */
export async function getMyLists(): Promise<ReadingList[]> {
  const { data } = await axiosInstance.get<PaginatedResponse<ReadingList>>(
    '/reading-lists/my',
  )
  return extractPageContent<ReadingList>(data)
}

/** Fetch paginated public reading lists. */
export async function getPublicLists(
  page: number,
): Promise<PaginatedResponse<ReadingList>> {
  const { data } = await axiosInstance.get<PaginatedResponse<ReadingList>>(
    '/reading-lists/public',
    { params: { page } },
  )
  return data
}

/** Fetch a reading list with its books. */
export async function getListDetail(
  id: string,
): Promise<ReadingListDetail> {
  const { data } = await axiosInstance.get<ReadingListDetail>(
    `/reading-lists/${id}`,
  )
  return data
}

/** Add a book to a reading list. */
export async function addBookToList(
  listId: string,
  bookId: string,
): Promise<ReadingListBook> {
  const { data } = await axiosInstance.post<ReadingListBook>(
    `/reading-lists/${listId}/books`,
    { bookId },
  )
  return data
}

/** Remove a book from a reading list. */
export async function removeBookFromList(
  listId: string,
  bookId: string,
): Promise<void> {
  await axiosInstance.delete(`/reading-lists/${listId}/books/${bookId}`)
}

/** Reorder books within a reading list. */
export async function reorderBooks(
  listId: string,
  req: ReorderReadingListRequest,
): Promise<void> {
  await axiosInstance.put(`/reading-lists/${listId}/books/order`, req)
}
