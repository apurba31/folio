import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import clsx from 'clsx'
import { ImageWithFallback } from '../ImageWithFallback/ImageWithFallback'
import { StarRating } from '../StarRating/StarRating'
import type { BookSummary } from '../../types/api'

interface BookCardProps {
  book: BookSummary
  className?: string
  compact?: boolean
}

export const BookCard = ({
  book,
  className = '',
  compact = false,
}: BookCardProps): JSX.Element => {
  const authorsText = book.authors
    .map((a) => `${a.firstName} ${a.lastName}`)
    .join(', ')
  const primaryGenre = book.genres[0]

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={clsx(
        'group relative rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-gray-800 dark:bg-gray-950',
        className,
      )}
    >
      <Link
        to={`/books/${book.id}`}
        className="block p-3"
        aria-label={`View ${book.title} by ${authorsText}`}
      >
        <ImageWithFallback
          src={book.coverImageUrl}
          alt={`Cover of ${book.title}`}
          fallbackTitle={book.title}
          className="mb-3 w-full"
        />

        {primaryGenre && (
          <span className="mb-1.5 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
            {primaryGenre.name}
          </span>
        )}

        <h3
          className={clsx(
            'font-semibold text-gray-900 dark:text-gray-100',
            compact ? 'text-sm leading-tight' : 'text-sm leading-snug',
            'line-clamp-2',
          )}
        >
          {book.title}
        </h3>

        <p className="mt-1 line-clamp-1 text-xs text-gray-500 dark:text-gray-400">
          {authorsText}
        </p>

        {!compact && (
          <div className="mt-2 flex items-center justify-between">
            <StarRating rating={book.avgRating} size="sm" />
            <span
              className={clsx(
                'rounded-full px-2 py-0.5 text-xs font-medium',
                book.availableCopies > 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                  : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
              )}
            >
              {book.availableCopies > 0 ? 'Available' : 'Waitlist'}
            </span>
          </div>
        )}
      </Link>
    </motion.div>
  )
}
