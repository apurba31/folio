import { axiosInstance } from './axiosInstance'
import type {
  AddCopyRequest,
  AdminStats,
  LibraryCopy,
  UpdateCopyRequest,
} from '../types/api'

/** Fetch aggregate admin dashboard statistics. */
export async function getAdminStats(): Promise<AdminStats> {
  const { data } = await axiosInstance.get<AdminStats>('/admin/stats')
  return data
}

/** Add a physical copy to the library. */
export async function addCopy(req: AddCopyRequest): Promise<LibraryCopy> {
  const { data } = await axiosInstance.post<LibraryCopy>('/copies', req)
  return data
}

/** Update a copy's condition, location, or availability. */
export async function updateCopy(
  copyId: string,
  req: UpdateCopyRequest,
): Promise<LibraryCopy> {
  const { data } = await axiosInstance.put<LibraryCopy>(
    `/copies/${copyId}`,
    req,
  )
  return data
}

/** Remove a copy from the library. */
export async function deleteCopy(copyId: string): Promise<void> {
  await axiosInstance.delete(`/copies/${copyId}`)
}
