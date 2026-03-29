export interface BookSearchParams {
  q?: string
  genre?: string
  authorId?: string
  lang?: string
  available?: boolean
  yearFrom?: number
  yearTo?: number
  sort?: string
  page?: number
  size?: number
}

export const queryKeys = {
  books: {
    all: ['books'] as const,
    lists: () => ['books', 'list'] as const,
    list: (params: BookSearchParams) => ['books', 'list', params] as const,
    details: () => ['books', 'detail'] as const,
    detail: (id: string) => ['books', 'detail', id] as const,
    reviews: (bookId: string) => ['books', bookId, 'reviews'] as const,
    reviewsPage: (bookId: string, page: number) =>
      ['books', bookId, 'reviews', page] as const,
  },
  genres: {
    all: ['genres'] as const,
  },
  authors: {
    all: ['authors'] as const,
    detail: (id: string) => ['authors', id] as const,
  },
  loans: {
    my: ['loans', 'my'] as const,
    overdue: (page: number) => ['loans', 'overdue', page] as const,
  },
  holds: {
    my: ['holds', 'my'] as const,
  },
  readingLists: {
    my: ['reading-lists', 'my'] as const,
    public: (page: number) => ['reading-lists', 'public', page] as const,
    detail: (id: string) => ['reading-lists', id] as const,
  },
  admin: {
    stats: ['admin', 'stats'] as const,
  },
  users: {
    me: ['users', 'me'] as const,
  },
} as const
