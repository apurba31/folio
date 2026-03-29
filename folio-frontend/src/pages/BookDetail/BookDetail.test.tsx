import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { BookDetail } from './BookDetail'
import type { BookDetail as BookDetailType, PaginatedResponse, Review } from '../../types/api'

const mockLogin = vi.fn()
const mockUseAuth = vi.fn()

const { mockBookDetail, emptyReviews } = vi.hoisted(() => {
  const book: BookDetailType = {
    id: 'book-1',
    title: 'Test Book',
    isbn: '9780451524935',
    subtitle: null,
    description: 'A great book about testing.',
    authors: [{ id: 'a1', firstName: 'Jane', lastName: 'Doe', bio: null, birthYear: 1980 }],
    genres: [{ id: 'g1', name: 'Fiction', slug: 'fiction' }],
    avgRating: 4.5,
    availableCopies: 2,
    totalCopies: 3,
    coverImageUrl: null,
    publishedYear: 2024,
    pageCount: 300,
    language: 'en',
    publisher: { id: 'p1', name: 'Test Publisher', country: 'US' },
  }
  const reviews: PaginatedResponse<Review> = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size: 10,
    number: 0,
    first: true,
    last: true,
  }
  return { mockBookDetail: book, emptyReviews: reviews }
})

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
    img: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
  },
}))

vi.mock('../../api/books.api', () => ({
  getBookById: vi.fn().mockResolvedValue(mockBookDetail),
  searchBooks: vi.fn().mockResolvedValue({ content: [], totalElements: 0, totalPages: 0, size: 5, number: 0, first: true, last: true }),
  getBookReviews: vi.fn().mockResolvedValue(emptyReviews),
}))

vi.mock('../../api/reviews.api', () => ({
  addReview: vi.fn().mockResolvedValue({ id: 'r1', rating: 5, body: 'Great!' }),
}))

vi.mock('../../api/loans.api', () => ({
  checkoutBook: vi.fn().mockResolvedValue({ id: 'l1' }),
}))

vi.mock('../../api/holds.api', () => ({
  placeHold: vi.fn().mockResolvedValue({ id: 'h1', queuePosition: 1 }),
  getMyHolds: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../api/readingLists.api', () => ({
  getMyLists: vi.fn().mockResolvedValue([]),
  addBookToList: vi.fn().mockResolvedValue({}),
}))

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  })

const renderBookDetail = () => {
  const queryClient = createQueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/books/book-1']}>
        <Routes>
          <Route path="/books/:id" element={<BookDetail />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('BookDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows borrow button when copies are available and user is member', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isMember: true,
      isLibrarian: false,
      login: mockLogin,
      profile: { googleSub: 'user-1', displayName: 'Test' },
    })

    renderBookDetail()

    await waitFor(() => {
      expect(screen.getByText('Borrow this Book')).toBeInTheDocument()
    })
  })

  it('shows sign in prompt when not authenticated', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isMember: false,
      isLibrarian: false,
      login: mockLogin,
      profile: null,
    })

    renderBookDetail()

    await waitFor(() => {
      expect(screen.getByText('Sign in to borrow')).toBeInTheDocument()
    })
  })

  it('shows place hold button when no copies and user is member', async () => {
    const { getBookById } = await import('../../api/books.api')
    vi.mocked(getBookById).mockResolvedValueOnce({
      ...mockBookDetail,
      availableCopies: 0,
    })

    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isMember: true,
      isLibrarian: false,
      login: mockLogin,
      profile: { googleSub: 'user-1', displayName: 'Test' },
    })

    renderBookDetail()

    await waitFor(() => {
      expect(screen.getByText('Place Hold')).toBeInTheDocument()
    })
  })

  it('shows book title and author', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isMember: false,
      isLibrarian: false,
      login: mockLogin,
      profile: null,
    })

    renderBookDetail()

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Test Book' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /jane doe/i })).toBeInTheDocument()
    })
  })

  it('shows review section with write prompt for authenticated member', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isMember: true,
      isLibrarian: false,
      login: mockLogin,
      profile: { googleSub: 'user-1', displayName: 'Test' },
    })

    renderBookDetail()

    await waitFor(() => {
      expect(screen.getByText('Reviews')).toBeInTheDocument()
      expect(screen.getByText('Write a Review')).toBeInTheDocument()
    })
  })
})
