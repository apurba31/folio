import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { BookCard } from './BookCard'
import type { BookSummary } from '../../types/api'

const mockBook: BookSummary = {
  id: 'book-1',
  title: 'The Great Gatsby',
  authors: [
    { id: 'a1', firstName: 'F. Scott', lastName: 'Fitzgerald', bio: null, birthYear: 1896 },
  ],
  genres: [{ id: 'g1', name: 'Classic Fiction', slug: 'classic-fiction' }],
  avgRating: 4.2,
  availableCopies: 3,
  coverImageUrl: 'https://example.com/cover.jpg',
  publishedYear: 1925,
}

const renderBookCard = (book: BookSummary = mockBook, compact = false) =>
  render(
    <MemoryRouter>
      <BookCard book={book} compact={compact} />
    </MemoryRouter>,
  )

describe('BookCard', () => {
  it('renders book title and authors correctly', () => {
    renderBookCard()
    expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
    expect(screen.getByText('F. Scott Fitzgerald')).toBeInTheDocument()
  })

  it('renders availability badge when copies are available', () => {
    renderBookCard()
    expect(screen.getByText('Available')).toBeInTheDocument()
  })

  it('renders waitlist badge when no copies are available', () => {
    renderBookCard({ ...mockBook, availableCopies: 0 })
    expect(screen.getByText('Waitlist')).toBeInTheDocument()
  })

  it('navigates to correct URL on click', () => {
    renderBookCard()
    const link = screen.getByRole('link', { name: /view the great gatsby/i })
    expect(link).toHaveAttribute('href', '/books/book-1')
  })

  it('renders cover placeholder when cover URL is missing', () => {
    renderBookCard({ ...mockBook, coverImageUrl: null })
    expect(
      screen.getByRole('img', { name: /cover placeholder for the great gatsby/i }),
    ).toBeInTheDocument()
  })

  it('renders genre badge for the primary genre', () => {
    renderBookCard()
    expect(screen.getByText('Classic Fiction')).toBeInTheDocument()
  })

  it('hides rating and availability in compact mode', () => {
    renderBookCard(mockBook, true)
    expect(screen.queryByText('Available')).not.toBeInTheDocument()
  })
})
