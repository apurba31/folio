// ---------------------------------------------------------------------------
// Domain types — mirrors Spring Boot DTOs exactly.
// ---------------------------------------------------------------------------

// --- Authors ----------------------------------------------------------------

export interface Author {
  id: string
  firstName: string
  lastName: string
  bio: string | null
  birthYear: number | null
}

// --- Genres -----------------------------------------------------------------

export interface Genre {
  id: string
  name: string
  slug: string
}

// --- Publishers --------------------------------------------------------------

export interface Publisher {
  id: string
  name: string
  country: string | null
}

// --- Books ------------------------------------------------------------------

export interface Book {
  id: string
  isbn: string
  title: string
  subtitle: string | null
  description: string | null
  publishedYear: number | null
  pageCount: number | null
  language: string
  coverImageKey: string | null
  publisher: Publisher | null
  createdAt: string
  updatedAt: string
}

export interface BookSummary {
  id: string
  title: string
  authors: Author[]
  genres: Genre[]
  avgRating: number
  availableCopies: number
  coverImageUrl: string | null
  publishedYear: number | null
}

export interface BookDetail extends BookSummary {
  isbn: string
  subtitle: string | null
  description: string | null
  pageCount: number | null
  language: string
  publisher: Publisher | null
  totalCopies: number
}

// --- Library copies ---------------------------------------------------------

export const CopyCondition = {
  NEW: 'NEW',
  GOOD: 'GOOD',
  FAIR: 'FAIR',
  POOR: 'POOR',
} as const

export type CopyCondition = (typeof CopyCondition)[keyof typeof CopyCondition]

export interface LibraryCopy {
  id: string
  bookId: string
  copyNumber: number
  condition: CopyCondition
  isAvailable: boolean
  locationCode: string | null
}

// --- Loans ------------------------------------------------------------------

export const LoanUrgency = {
  OK: 'OK',
  SOON: 'SOON',
  OVERDUE: 'OVERDUE',
} as const

export type LoanUrgency = (typeof LoanUrgency)[keyof typeof LoanUrgency]

export interface LoanRecord {
  id: string
  book: BookSummary
  copyId: string
  loanedAt: string
  dueDate: string
  returnedAt: string | null
  overdueFine: number
  daysRemaining: number
  isOverdue: boolean
  urgency: LoanUrgency
}

// --- Holds ------------------------------------------------------------------

export const HoldStatus = {
  ACTIVE: 'ACTIVE',
  FULFILLED: 'FULFILLED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
} as const

export type HoldStatus = (typeof HoldStatus)[keyof typeof HoldStatus]

export interface Hold {
  id: string
  book: BookSummary
  googleSub: string
  placedAt: string
  expiresAt: string
  status: HoldStatus
  queuePosition: number
}

// --- Reviews ----------------------------------------------------------------

export interface Review {
  id: string
  bookId: string
  googleSub: string
  displayName: string
  avatarUrl: string | null
  rating: number
  body: string | null
  createdAt: string
  updatedAt: string
  isFlagged: boolean
}

// --- Reading lists ----------------------------------------------------------

export interface ReadingList {
  id: string
  ownerGoogleSub: string
  ownerDisplayName: string
  name: string
  description: string | null
  isPublic: boolean
  bookCount: number
  createdAt: string
}

export interface ReadingListDetail extends ReadingList {
  books: ReadingListBook[]
}

export interface ReadingListBook {
  book: BookSummary
  addedAt: string
  sortOrder: number
}

// --- Admin ------------------------------------------------------------------

export interface AdminStats {
  totalBooks: number
  totalCopies: number
  activeLoans: number
  overdueLoans: number
  activeMembers: number
  totalReviews: number
  flaggedReviews: number
  topGenres: GenreStat[]
  loansLast7Days: DayStat[]
}

export interface GenreStat {
  genre: Genre
  loanCount: number
}

export interface DayStat {
  date: string
  count: number
}

export interface OverdueLoan {
  loan: LoanRecord
  memberName: string
  memberEmail: string
}

// --- Pagination (Spring Page<T>) --------------------------------------------

export interface PaginatedResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

// --- API error (RFC 7807 ProblemDetail) -------------------------------------

export interface ApiError {
  type: string
  title: string
  status: number
  detail: string
  instance: string
  errors?: FieldError[]
}

export interface FieldError {
  field: string
  rejectedValue: unknown
  message: string
}

// --- Request types ----------------------------------------------------------

export interface CreateBookRequest {
  title: string
  isbn: string
  subtitle?: string
  description?: string
  publishedYear?: number
  pageCount?: number
  language?: string
  primaryAuthorId: string
  additionalAuthorIds?: string[]
  genreIds: string[]
  publisherId: string
}

export type UpdateBookRequest = Partial<CreateBookRequest>

export interface CreateReviewRequest {
  rating: number
  body?: string
}

export interface PlaceHoldRequest {
  bookId: string
}

export interface CheckoutRequest {
  bookId: string
}

export interface UpdateProfileRequest {
  displayName?: string
  bio?: string
}

export interface AddCopyRequest {
  bookId: string
  condition: CopyCondition
  locationCode?: string
}

export interface UpdateCopyRequest {
  condition?: CopyCondition
  locationCode?: string
  isAvailable?: boolean
}

export interface AddToReadingListRequest {
  bookId: string
}

export interface ReorderReadingListRequest {
  orderedBookIds: string[]
}

export interface CreateReadingListRequest {
  name: string
  description?: string
  isPublic?: boolean
}
