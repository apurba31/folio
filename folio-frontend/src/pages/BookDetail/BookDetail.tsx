import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { ChevronDownIcon, ChevronUpIcon, BookmarkIcon } from '@heroicons/react/24/outline'
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid'
import { useAuth } from '../../hooks/useAuth'
import { getBookById, searchBooks, getBookReviews } from '../../api/books.api'
import { addReview } from '../../api/reviews.api'
import { checkoutBook } from '../../api/loans.api'
import { placeHold, getMyHolds } from '../../api/holds.api'
import { getMyLists, addBookToList } from '../../api/readingLists.api'
import { queryKeys } from '../../lib/queryKeys'
import { getErrorMessage } from '../../utils/http.utils'
import { ImageWithFallback } from '../../components/ImageWithFallback/ImageWithFallback'
import { StarRating } from '../../components/StarRating/StarRating'
import { BookCard } from '../../components/BookCard/BookCard'
import { BookCardSkeleton } from '../../components/BookCard/BookCardSkeleton'
import type { CreateReviewRequest, Review, ReadingList, BookSummary, HoldStatus } from '../../types/api'

export const BookDetail = (): JSX.Element => {
  const { id } = useParams<{ id: string }>()
  const bookId = id ?? ''
  const queryClient = useQueryClient()
  const { isMember, isLibrarian, login, profile } = useAuth()

  const [descExpanded, setDescExpanded] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewBody, setReviewBody] = useState('')
  const [reviewPage, setReviewPage] = useState(0)
  const [saveDropdownOpen, setSaveDropdownOpen] = useState(false)

  const bookQuery = useQuery({
    queryKey: queryKeys.books.detail(bookId),
    queryFn: () => getBookById(bookId),
    enabled: !!bookId,
  })

  const reviewsQuery = useQuery({
    queryKey: queryKeys.books.reviewsPage(bookId, reviewPage),
    queryFn: () => getBookReviews(bookId, reviewPage),
    enabled: !!bookId,
  })

  const holdsQuery = useQuery({
    queryKey: queryKeys.holds.my,
    queryFn: getMyHolds,
    enabled: isMember,
  })

  const readingListsQuery = useQuery({
    queryKey: queryKeys.readingLists.my,
    queryFn: getMyLists,
    enabled: isMember && saveDropdownOpen,
  })

  const relatedQuery = useQuery({
    queryKey: queryKeys.books.list({
      genre: bookQuery.data?.genres[0]?.slug,
      size: 5,
      page: 0,
    }),
    queryFn: () =>
      searchBooks({ genre: bookQuery.data?.genres[0]?.slug, size: 5, page: 0 }),
    enabled: !!bookQuery.data?.genres[0],
  })

  const checkoutMutation = useMutation({
    mutationFn: () => checkoutBook(bookId),
    onSuccess: () => {
      toast.success('Checked out!')
      queryClient.invalidateQueries({ queryKey: queryKeys.books.detail(bookId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.loans.my })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const holdMutation = useMutation({
    mutationFn: () => placeHold(bookId),
    onSuccess: (data) => {
      toast.success(`Hold placed — position #${data.queuePosition} in queue`)
      queryClient.invalidateQueries({ queryKey: queryKeys.holds.my })
      queryClient.invalidateQueries({ queryKey: queryKeys.books.detail(bookId) })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const reviewMutation = useMutation({
    mutationFn: (data: CreateReviewRequest) => addReview(bookId, data),
    onSuccess: () => {
      toast.success('Review submitted!')
      setReviewOpen(false)
      setReviewRating(0)
      setReviewBody('')
      queryClient.invalidateQueries({ queryKey: queryKeys.books.reviews(bookId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.books.detail(bookId) })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const addToListMutation = useMutation({
    mutationFn: (listId: string) => addBookToList(listId, bookId),
    onSuccess: () => {
      toast.success('Added to reading list!')
      setSaveDropdownOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const book = bookQuery.data
  const activeHold = holdsQuery.data?.find(
    (h) => h.book.id === bookId && (h.status as HoldStatus) === 'ACTIVE',
  )
  const hasReviewed = reviewsQuery.data?.content.some(
    (r: Review) => r.googleSub === profile?.googleSub,
  )
  const relatedBooks = relatedQuery.data?.content.filter(
    (b: BookSummary) => b.id !== bookId,
  )

  if (bookQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl animate-pulse space-y-6 py-6">
        <div className="flex flex-col gap-8 md:flex-row">
          <div className="aspect-[2/3] w-full max-w-xs rounded-xl bg-gray-200 dark:bg-gray-800" />
          <div className="flex-1 space-y-4">
            <div className="h-8 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-5 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-32 w-full rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        </div>
      </div>
    )
  }

  if (bookQuery.isError) {
    return (
      <div className="flex flex-col items-center py-20 text-center">
        <div className="mb-4 text-4xl">📚</div>
        <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
          Could not load book details
        </p>
        <button
          type="button"
          onClick={() => bookQuery.refetch()}
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!book) return <div />

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="mx-auto max-w-5xl space-y-10 py-2"
    >
      {/* ─── Book Header ─── */}
      <div className="flex flex-col gap-8 md:flex-row">
        {/* Cover */}
        <div className="relative w-full max-w-xs shrink-0 self-start">
          <ImageWithFallback
            src={book.coverImageUrl}
            alt={`Cover of ${book.title}`}
            fallbackTitle={book.title}
            className="shadow-lg"
          />
          {/* Save button */}
          {isMember && (
            <div className="absolute right-2 top-2">
              <button
                type="button"
                onClick={() => setSaveDropdownOpen(!saveDropdownOpen)}
                aria-label="Save to reading list"
                className="rounded-full bg-white/90 p-2 shadow-md backdrop-blur-sm transition hover:bg-white dark:bg-gray-900/90 dark:hover:bg-gray-900"
              >
                {saveDropdownOpen ? (
                  <BookmarkSolidIcon className="h-5 w-5 text-indigo-600" />
                ) : (
                  <BookmarkIcon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                )}
              </button>
              {saveDropdownOpen && (
                <div className="absolute right-0 z-10 mt-2 w-56 rounded-xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-900">
                  <p className="px-2 py-1 text-xs font-semibold uppercase text-gray-500">
                    Save to list
                  </p>
                  {readingListsQuery.isLoading && (
                    <div className="px-2 py-3 text-sm text-gray-400">Loading…</div>
                  )}
                  {readingListsQuery.data?.map((list: ReadingList) => (
                    <button
                      key={list.id}
                      type="button"
                      onClick={() => addToListMutation.mutate(list.id)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm text-gray-700 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      {list.name}
                    </button>
                  ))}
                  {readingListsQuery.data?.length === 0 && (
                    <Link
                      to="/reading-lists"
                      className="block px-3 py-2 text-sm text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Create your first reading list
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 space-y-4">
          <h1 className="font-serif text-3xl font-bold text-gray-900 dark:text-gray-100 lg:text-4xl">
            {book.title}
          </h1>
          {book.subtitle && (
            <p className="text-lg text-gray-600 dark:text-gray-400">{book.subtitle}</p>
          )}

          {/* Authors */}
          <div className="flex flex-wrap gap-1 text-sm">
            <span className="text-gray-500 dark:text-gray-400">by</span>
            {book.authors.map((author, i) => (
              <span key={author.id}>
                <Link
                  to={`/catalog?authorId=${author.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {author.firstName} {author.lastName}
                </Link>
                {i < book.authors.length - 1 && (
                  <span className="text-gray-400">, </span>
                )}
              </span>
            ))}
          </div>

          {/* Genres */}
          <div className="flex flex-wrap gap-2">
            {book.genres.map((genre) => (
              <Link
                key={genre.id}
                to={`/catalog?genre=${genre.slug}`}
                className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
              >
                {genre.name}
              </Link>
            ))}
          </div>

          {/* Rating */}
          <StarRating
            rating={book.avgRating}
            size="md"
          />

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
            {book.publisher && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">Publisher</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{book.publisher.name}</p>
              </div>
            )}
            {book.publishedYear && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">Year</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{book.publishedYear}</p>
              </div>
            )}
            {book.pageCount && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">Pages</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{book.pageCount}</p>
              </div>
            )}
            <div>
              <span className="text-gray-500 dark:text-gray-400">Language</span>
              <p className="font-medium text-gray-900 dark:text-gray-100">{book.language}</p>
            </div>
            {book.isbn && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">ISBN</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{book.isbn}</p>
              </div>
            )}
          </div>

          {/* ─── Availability Widget ─── */}
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/50">
            {book.availableCopies > 0 ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {book.availableCopies} {book.availableCopies === 1 ? 'copy' : 'copies'} available
                </span>
                <div className="mt-3">
                  {isMember ? (
                    <button
                      type="button"
                      onClick={() => checkoutMutation.mutate()}
                      disabled={checkoutMutation.isPending}
                      className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                    >
                      {checkoutMutation.isPending ? 'Checking out…' : 'Borrow this Book'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={login}
                      className="rounded-lg border border-indigo-600 px-5 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:border-indigo-400 dark:text-indigo-400 dark:hover:bg-indigo-900/20"
                    >
                      Sign in to borrow
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  <span className="h-2 w-2 rounded-full bg-gray-400" />
                  No copies available
                </span>
                <div className="mt-3">
                  {isMember ? (
                    activeHold ? (
                      <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                        Hold placed — position #{activeHold.queuePosition} in queue
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => holdMutation.mutate()}
                        disabled={holdMutation.isPending}
                        className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-500 disabled:opacity-50"
                      >
                        {holdMutation.isPending ? 'Placing hold…' : 'Place Hold'}
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={login}
                      className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      Sign in to join waitlist
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Description */}
          {book.description && (
            <div>
              <p
                className={`text-sm leading-relaxed text-gray-700 dark:text-gray-300 ${
                  !descExpanded ? 'line-clamp-4' : ''
                }`}
              >
                {book.description}
              </p>
              {book.description.length > 300 && (
                <button
                  type="button"
                  onClick={() => setDescExpanded(!descExpanded)}
                  className="mt-1 flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {descExpanded ? (
                    <>
                      Show less <ChevronUpIcon className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Read more <ChevronDownIcon className="h-4 w-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── Reviews ─── */}
      <section>
        <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-gray-100">
          Reviews
          {reviewsQuery.data && (
            <span className="ml-2 text-base font-normal text-gray-500">
              ({reviewsQuery.data.totalElements})
            </span>
          )}
        </h2>

        {/* Write review */}
        {isMember && !hasReviewed && (
          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
            {!reviewOpen ? (
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Write a Review
              </button>
            ) : (
              <div className="space-y-3">
                <StarRating
                  rating={reviewRating}
                  interactive
                  onRate={setReviewRating}
                  showValue={false}
                  size="lg"
                />
                <textarea
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  placeholder="Share your thoughts (optional)…"
                  rows={3}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm outline-none ring-indigo-400 transition focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={reviewRating === 0 || reviewMutation.isPending}
                    onClick={() =>
                      reviewMutation.mutate({
                        rating: reviewRating,
                        body: reviewBody.trim() || undefined,
                      })
                    }
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {reviewMutation.isPending ? 'Submitting…' : 'Submit Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewOpen(false)
                      setReviewRating(0)
                      setReviewBody('')
                    }}
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Review list */}
        {reviewsQuery.isLoading && (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse space-y-2 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-800" />
                  <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
                </div>
                <div className="h-3 w-full rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
              </div>
            ))}
          </div>
        )}

        {reviewsQuery.data && reviewsQuery.data.content.length === 0 && (
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            No reviews yet. Be the first to share your thoughts!
          </p>
        )}

        {reviewsQuery.data && reviewsQuery.data.content.length > 0 && (
          <div className="space-y-4">
            {reviewsQuery.data.content.map((review: Review) => (
              <div
                key={review.id}
                className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
              >
                <div className="flex items-center gap-3">
                  {review.avatarUrl ? (
                    <img
                      src={review.avatarUrl}
                      alt={review.displayName}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      {review.displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {review.displayName}
                    </p>
                    <div className="flex items-center gap-2">
                      <StarRating rating={review.rating} size="sm" showValue={false} />
                      <span className="text-xs text-gray-400">
                        {new Date(review.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                  {review.isFlagged && isLibrarian && (
                    <span className="ml-auto rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600 dark:bg-red-900/30 dark:text-red-400">
                      Flagged
                    </span>
                  )}
                </div>
                {review.body && (
                  <p className="mt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                    {review.body}
                  </p>
                )}
              </div>
            ))}

            {/* Review pagination */}
            {reviewsQuery.data.totalPages > 1 && (
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={reviewPage === 0}
                  onClick={() => setReviewPage((p) => p - 1)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 transition hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Previous
                </button>
                <span className="flex items-center text-sm text-gray-500">
                  {reviewPage + 1} / {reviewsQuery.data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={reviewPage >= reviewsQuery.data.totalPages - 1}
                  onClick={() => setReviewPage((p) => p + 1)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 transition hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ─── Related Books ─── */}
      {relatedBooks && relatedBooks.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-gray-100">
            Related Books
          </h2>
          <div className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4">
            {relatedBooks.map((rb: BookSummary) => (
              <div key={rb.id} className="w-40 shrink-0 snap-start sm:w-48">
                <BookCard book={rb} compact />
              </div>
            ))}
          </div>
        </section>
      )}
      {relatedQuery.isLoading && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-gray-100">
            Related Books
          </h2>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-40 shrink-0 sm:w-48">
                <BookCardSkeleton />
              </div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  )
}
