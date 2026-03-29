import { FormEvent, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../../hooks/useAuth'
import { searchBooks } from '../../api/books.api'
import { getGenres } from '../../api/genres.api'
import { queryKeys } from '../../lib/queryKeys'
import { BookCard } from '../../components/BookCard/BookCard'
import { BookCardSkeleton } from '../../components/BookCard/BookCardSkeleton'
import { FolioLogo } from '../../components/Navbar/FolioLogo'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, type: 'spring', stiffness: 300, damping: 30 },
  }),
}

const stagger = {
  visible: { transition: { staggerChildren: 0.06 } },
}

const pillVariant = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 400, damping: 28 } },
}

const QUOTES = [
  { text: 'A room without books is like a body without a soul.', author: 'Cicero' },
  { text: 'Libraries are the wardrobes of literature.', author: 'Dioscorides' },
  { text: 'Reading is to the mind what exercise is to the body.', author: 'Joseph Addison' },
] as const

export const Landing = (): JSX.Element => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [query, setQuery] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const booksQuery = useQuery({
    queryKey: queryKeys.books.list({ sort: 'newest', size: 8, page: 0 }),
    queryFn: () => searchBooks({ sort: 'newest', size: 8, page: 0 }),
  })

  const genresQuery = useQuery({
    queryKey: queryKeys.genres.all,
    queryFn: getGenres,
  })

  const handleSearch = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog')
  }

  const scroll = (direction: 'left' | 'right'): void => {
    const el = scrollRef.current
    if (!el) return
    const amount = el.clientWidth * 0.8
    el.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' })
  }

  return (
    <div className="-mx-4 -mt-4 sm:-mx-6 sm:-mt-6">
      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden bg-[#0f172a] px-4 py-20 sm:px-6 sm:py-28 lg:py-36">
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '40px 40px' }} />
        <div className="relative mx-auto max-w-4xl text-center">
          <motion.h1
            custom={0}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="font-serif text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            A library is an ever-growing&nbsp;mind.
          </motion.h1>

          <motion.p
            custom={1}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="mx-auto mt-5 max-w-2xl text-lg text-gray-300 sm:text-xl"
          >
            Folio is a modern library platform — discover books, borrow with a click,
            and track your reading journey all in one place.
          </motion.p>

          <motion.form
            custom={2}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            onSubmit={handleSearch}
            className="mx-auto mt-8 max-w-xl"
            role="search"
            aria-label="Search the catalog"
          >
            <div className="relative">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search books, authors, or topics…"
                className="w-full rounded-2xl border border-gray-700 bg-gray-900/60 py-3.5 pl-12 pr-4 text-base text-white outline-none ring-indigo-500 backdrop-blur-sm transition placeholder:text-gray-500 focus:border-indigo-500 focus:ring-2"
                aria-label="Search catalog"
              />
            </div>
          </motion.form>

          <motion.div
            custom={3}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              to="/catalog"
              className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500 hover:shadow-indigo-500/40"
            >
              Browse Catalog
            </Link>
            {!isAuthenticated && (
              <Link
                to="/login"
                className="rounded-xl border border-gray-600 px-6 py-3 text-sm font-semibold text-gray-200 transition hover:border-gray-400 hover:text-white"
              >
                Sign In
              </Link>
            )}
          </motion.div>
        </div>
      </section>

      {/* ─── Recently Added ─── */}
      <section className="px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Recently Added
            </h2>
            <div className="hidden gap-2 sm:flex">
              <button
                type="button"
                onClick={() => scroll('left')}
                aria-label="Scroll left"
                className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                aria-label="Scroll right"
                className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4"
            style={{ scrollSnapType: 'x mandatory' }}
          >
            {booksQuery.isLoading &&
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="w-44 shrink-0 snap-start sm:w-52">
                  <BookCardSkeleton />
                </div>
              ))}
            {booksQuery.isError && (
              <div className="flex w-full flex-col items-center py-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">
                  Failed to load books.
                </p>
                <button
                  type="button"
                  onClick={() => booksQuery.refetch()}
                  className="mt-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Try again
                </button>
              </div>
            )}
            {booksQuery.data?.content?.map((book) => (
              <div key={book.id} className="w-44 shrink-0 snap-start sm:w-52">
                <BookCard book={book} />
              </div>
            ))}
            {booksQuery.data && booksQuery.data.content?.length === 0 && (
              <p className="py-8 text-center text-gray-500 dark:text-gray-400">
                No books in the catalog yet.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ─── Browse by Genre ─── */}
      <section className="bg-gray-50 px-4 py-12 dark:bg-gray-900/50 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="mb-8 text-2xl font-bold text-gray-900 dark:text-gray-100">
            Browse by Genre
          </h2>

          {genresQuery.isLoading && (
            <div className="flex flex-wrap justify-center gap-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className="h-10 w-24 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800"
                />
              ))}
            </div>
          )}

          {genresQuery.isError && (
            <div className="text-center">
              <p className="text-gray-500 dark:text-gray-400">
                Could not load genres.
              </p>
              <button
                type="button"
                onClick={() => genresQuery.refetch()}
                className="mt-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Retry
              </button>
            </div>
          )}

          {genresQuery.data && (
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-50px' }}
              className="flex flex-wrap justify-center gap-3"
            >
              {genresQuery.data.map((genre) => (
                <motion.div key={genre.id} variants={pillVariant}>
                  <Link
                    to={`/catalog?genre=${genre.slug}`}
                    className="inline-block rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-indigo-600 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-300"
                  >
                    {genre.name}
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}

          {genresQuery.data?.length === 0 && (
            <p className="text-gray-500 dark:text-gray-400">No genres available.</p>
          )}
        </div>
      </section>

      {/* ─── Quotes ─── */}
      <section className="px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-10">
          {QUOTES.map((q, i) => (
            <motion.blockquote
              key={i}
              initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ type: 'spring', stiffness: 200, damping: 28 }}
              className={`max-w-lg ${i % 2 === 0 ? 'mr-auto text-left' : 'ml-auto text-right'}`}
            >
              <p className="font-serif text-xl italic text-gray-700 dark:text-gray-300 sm:text-2xl">
                &ldquo;{q.text}&rdquo;
              </p>
              <footer className="mt-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                — {q.author}
              </footer>
            </motion.blockquote>
          ))}
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-gray-200 bg-[#0f172a] px-4 py-10 dark:border-gray-800 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <div className="flex items-center gap-2">
            <FolioLogo className="h-7 w-auto" />
            <span className="text-sm font-semibold text-gray-300">Folio</span>
            <span className="text-xs text-gray-500">— Your library, reimagined.</span>
          </div>

          <nav className="flex gap-6 text-sm text-gray-400" aria-label="Footer navigation">
            <Link to="/catalog" className="transition hover:text-white">
              Catalog
            </Link>
            <Link to="/about" className="transition hover:text-white">
              About
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-white"
            >
              GitHub
            </a>
          </nav>

          <p className="text-xs text-gray-500">
            Built with Spring Boot &amp; React
          </p>
        </div>
      </footer>
    </div>
  )
}
