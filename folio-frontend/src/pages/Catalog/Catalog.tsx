import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AdjustmentsHorizontalIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { searchBooks } from '../../api/books.api'
import { getGenres } from '../../api/genres.api'
import { queryKeys } from '../../lib/queryKeys'
import type { BookSearchParams } from '../../hooks/queries/queryKeys'
import { BookCard } from '../../components/BookCard/BookCard'
import { BookCardSkeleton } from '../../components/BookCard/BookCardSkeleton'
import { useMediaQuery } from '../../hooks/useMediaQuery'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'rating', label: 'Highest Rated' },
] as const

const LANGUAGES = [
  { value: '', label: 'All Languages' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'other', label: 'Other' },
] as const

const PAGE_SIZE = 12

export const Catalog = (): JSX.Element => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '')
  const gridRef = useRef<HTMLDivElement>(null)
  const isDesktop = useMediaQuery('(min-width: 768px)')

  const params: BookSearchParams = useMemo(() => {
    const availableRaw = searchParams.get('available')
    const yearFromRaw = searchParams.get('yearFrom')
    const yearToRaw = searchParams.get('yearTo')
    return {
      q: searchParams.get('q') ?? undefined,
      genre: searchParams.get('genre') ?? undefined,
      lang: searchParams.get('lang') ?? undefined,
      available: availableRaw === 'true' ? true : undefined,
      yearFrom: yearFromRaw ? Number(yearFromRaw) : undefined,
      yearTo: yearToRaw ? Number(yearToRaw) : undefined,
      sort: searchParams.get('sort') ?? 'newest',
      page: Number(searchParams.get('page') ?? 0),
      size: PAGE_SIZE,
    }
  }, [searchParams])

  const booksQuery = useQuery({
    queryKey: queryKeys.books.list(params),
    queryFn: () => searchBooks(params),
    staleTime: 5 * 60 * 1000,
    placeholderData: (prev) => prev,
  })

  const genresQuery = useQuery({
    queryKey: queryKeys.genres.all,
    queryFn: getGenres,
    staleTime: 10 * 60 * 1000,
  })

  const updateParam = useCallback(
    (key: string, value: string | undefined) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        if (value === undefined || value === '') {
          next.delete(key)
        } else {
          next.set(key, value)
        }
        if (key !== 'page') next.delete('page')
        return next
      })
    },
    [setSearchParams],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      updateParam('q', searchInput.trim() || undefined)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput, updateParam])

  const clearAllFilters = useCallback(() => {
    setSearchParams(new URLSearchParams())
    setSearchInput('')
  }, [setSearchParams])

  const hasActiveFilters = useMemo(() => {
    const keys = ['q', 'genre', 'lang', 'available', 'yearFrom', 'yearTo']
    return keys.some((k) => searchParams.has(k))
  }, [searchParams])

  const setPage = useCallback(
    (page: number) => {
      updateParam('page', String(page))
      gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    [updateParam],
  )

  const selectedGenres = useMemo(() => {
    const g = searchParams.get('genre')
    return g ? g.split(',') : []
  }, [searchParams])

  const toggleGenre = useCallback(
    (slug: string) => {
      const current = new Set(selectedGenres)
      if (current.has(slug)) {
        current.delete(slug)
      } else {
        current.add(slug)
      }
      const value = [...current].join(',')
      updateParam('genre', value || undefined)
    },
    [selectedGenres, updateParam],
  )

  const filterContent = (
    <div className="space-y-6">
      {/* Search */}
      <div>
        <label htmlFor="catalog-search" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Search
        </label>
        <div className="relative">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            id="catalog-search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Title, author, keyword…"
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none ring-indigo-400 transition focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
        </div>
      </div>

      {/* Genres */}
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Genre</p>
        <div className="max-h-48 space-y-1.5 overflow-y-auto">
          {genresQuery.isLoading &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-5 w-28 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
            ))}
          {(Array.isArray(genresQuery.data) ? genresQuery.data : []).map((genre) => (
            <label key={genre.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={selectedGenres.includes(genre.slug)}
                onChange={() => toggleGenre(genre.slug)}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 dark:border-gray-600"
              />
              <span>{genre.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Available only */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Available only
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={searchParams.get('available') === 'true'}
          onClick={() =>
            updateParam(
              'available',
              searchParams.get('available') === 'true' ? undefined : 'true',
            )
          }
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            searchParams.get('available') === 'true'
              ? 'bg-indigo-600'
              : 'bg-gray-200 dark:bg-gray-700'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
              searchParams.get('available') === 'true' ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Language */}
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Language</p>
        <div className="space-y-1.5">
          {LANGUAGES.map((lang) => (
            <label key={lang.value} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="radio"
                name="language"
                checked={(searchParams.get('lang') ?? '') === lang.value}
                onChange={() => updateParam('lang', lang.value || undefined)}
                className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500 dark:border-gray-600"
              />
              <span>{lang.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Year range */}
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Publication Year</p>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="From"
            value={searchParams.get('yearFrom') ?? ''}
            onChange={(e) => updateParam('yearFrom', e.target.value || undefined)}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none ring-indigo-400 transition focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
          <input
            type="number"
            placeholder="To"
            value={searchParams.get('yearTo') ?? ''}
            onChange={(e) => updateParam('yearTo', e.target.value || undefined)}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none ring-indigo-400 transition focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
        </div>
      </div>

      {/* Sort */}
      <div>
        <label htmlFor="sort-select" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Sort by
        </label>
        <select
          id="sort-select"
          value={searchParams.get('sort') ?? 'newest'}
          onChange={(e) => updateParam('sort', e.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none ring-indigo-400 transition focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Clear */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full rounded-lg border border-gray-200 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Clear all filters
        </button>
      )}
    </div>
  )

  const pageData = booksQuery.data
  const bookContent = pageData?.content ?? []
  const totalPages = pageData?.totalPages ?? 0
  const currentPage = pageData?.number ?? 0
  const totalElements = pageData?.totalElements ?? 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Mobile filter toggle */}
      {!isDesktop && (
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="mb-4 flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <AdjustmentsHorizontalIcon className="h-5 w-5" />
          Filters
          {hasActiveFilters && (
            <span className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-xs text-white">
              !
            </span>
          )}
        </button>
      )}

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && !isDesktop && (
          <motion.div
            className="fixed inset-0 z-50 flex bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileFiltersOpen(false)}
          >
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="h-full w-72 overflow-y-auto bg-white p-5 shadow-xl dark:bg-gray-950"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              {filterContent}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-6" ref={gridRef}>
        {/* Desktop sidebar */}
        {isDesktop && (
          <aside className="w-[280px] shrink-0">
            <div className="sticky top-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">
                Filters
              </h2>
              {filterContent}
            </div>
          </aside>
        )}

        {/* Book grid */}
        <div className="min-w-0 flex-1">
          {/* Results count */}
          {pageData && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
              {totalElements} book{totalElements !== 1 ? 's' : ''} found
            </p>
          )}

          {/* Loading */}
          {booksQuery.isLoading && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                <BookCardSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Error */}
          {booksQuery.isError && (
            <div className="flex flex-col items-center py-16 text-center">
              <div className="mb-4 text-4xl">⚠️</div>
              <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
                Something went wrong
              </p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                We couldn&apos;t load the catalog. Please try again.
              </p>
              <button
                type="button"
                onClick={() => booksQuery.refetch()}
                className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty */}
          {pageData && bookContent.length === 0 && (
            <div className="flex flex-col items-center py-16 text-center">
              <svg viewBox="0 0 120 120" className="mb-4 h-24 w-24 text-gray-300 dark:text-gray-600" fill="none">
                <circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="4" />
                <line x1="72" y1="72" x2="100" y2="100" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                <line x1="40" y1="45" x2="60" y2="45" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                <line x1="40" y1="55" x2="55" y2="55" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
                No books found for your search
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-3 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Try removing some filters
              </button>
            </div>
          )}

          {/* Results */}
          {pageData && bookContent.length > 0 && (
            <motion.div
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.04 } } }}
            >
              {bookContent.map((book) => (
                <motion.div
                  key={book.id}
                  variants={{
                    hidden: { opacity: 0, y: 16 },
                    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 28 } },
                  }}
                >
                  <BookCard book={book} />
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-1" aria-label="Pagination">
              <button
                type="button"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }).map((_, i) => {
                if (
                  totalPages <= 7 ||
                  i === 0 ||
                  i === totalPages - 1 ||
                  Math.abs(i - currentPage) <= 1
                ) {
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPage(i)}
                      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                        i === currentPage
                          ? 'bg-indigo-600 text-white'
                          : 'border border-gray-200 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                      }`}
                    >
                      {i + 1}
                    </button>
                  )
                }
                if (i === 1 && currentPage > 3) {
                  return <span key="start-ellipsis" className="px-1 text-gray-400">…</span>
                }
                if (i === totalPages - 2 && currentPage < totalPages - 4) {
                  return <span key="end-ellipsis" className="px-1 text-gray-400">…</span>
                }
                return null
              })}
              <button
                type="button"
                disabled={currentPage === totalPages - 1}
                onClick={() => setPage(currentPage + 1)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Next
              </button>
            </nav>
          )}
        </div>
      </div>
    </motion.div>
  )
}
