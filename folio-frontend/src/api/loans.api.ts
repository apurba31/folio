import { axiosInstance } from './axiosInstance'
import { extractPageContent } from './pageContent'
import type {
  LoanRecord,
  OverdueLoan,
  PaginatedResponse,
} from '../types/api'

/** Check out a book — creates a new loan. */
export async function checkoutBook(bookId: string): Promise<LoanRecord> {
  const { data } = await axiosInstance.post<LoanRecord>('/loans/checkout', {
    bookId,
  })
  return data
}

/** Return a loaned book. */
export async function returnBook(loanId: string): Promise<LoanRecord> {
  const { data } = await axiosInstance.put<LoanRecord>(
    `/loans/${loanId}/return`,
  )
  return data
}

/** Fetch all active loans for the current user. */
export async function getMyLoans(): Promise<LoanRecord[]> {
  const { data } = await axiosInstance.get<PaginatedResponse<LoanRecord>>('/loans/my')
  return extractPageContent<LoanRecord>(data)
}

/** Fetch paginated overdue loans (admin). */
export async function getOverdueLoans(
  page: number,
): Promise<PaginatedResponse<OverdueLoan>> {
  const { data } = await axiosInstance.get<PaginatedResponse<OverdueLoan>>(
    '/admin/loans/overdue',
    { params: { page } },
  )
  return data
}
