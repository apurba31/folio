import { useCallback, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import {
  BookOpenIcon,
  Square3Stack3DIcon,
  ArrowsRightLeftIcon,
  ExclamationTriangleIcon,
  UsersIcon,
  FlagIcon,
  CheckCircleIcon,
  PlusIcon,
  XMarkIcon,
  PhotoIcon,
} from '@heroicons/react/24/outline'
import { getAdminStats } from '../../api/admin.api'
import { getOverdueLoans, returnBook } from '../../api/loans.api'
import { createBook } from '../../api/books.api'
import { getGenres } from '../../api/genres.api'
import { getAuthors } from '../../api/authors.api'
import { queryKeys } from '../../lib/queryKeys'
import { getErrorMessage } from '../../utils/http.utils'
import type { CreateBookRequest, Author, PaginatedResponse, OverdueLoan } from '../../types/api'

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 28 } },
}

export const AdminPanel = (): JSX.Element => {
  const queryClient = useQueryClient()
  const [overduePage, setOverduePage] = useState(0)
  const [addBookOpen, setAddBookOpen] = useState(false)

  const statsQuery = useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: getAdminStats,
    staleTime: 5 * 60 * 1000,
  })

  const overdueQuery = useQuery({
    queryKey: queryKeys.loans.overdue(overduePage),
    queryFn: () => getOverdueLoans(overduePage),
  })

  const markReturnedMutation = useMutation({
    mutationFn: (loanId: string) => returnBook(loanId),
    onSuccess: () => {
      toast.success('Marked as returned')
      queryClient.invalidateQueries({ queryKey: queryKeys.loans.overdue(overduePage) })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const stats = statsQuery.data
  const maxBarValue = useMemo(
    () => Math.max(1, ...(stats?.loansLast7Days.map((d) => d.count) ?? [1])),
    [stats],
  )

  const statCards = stats
    ? [
        { label: 'Total Books', value: stats.totalBooks, icon: BookOpenIcon, color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-900/30' },
        { label: 'Total Copies', value: stats.totalCopies, icon: Square3Stack3DIcon, color: 'text-cyan-600 bg-cyan-50 dark:text-cyan-400 dark:bg-cyan-900/30' },
        { label: 'Active Loans', value: stats.activeLoans, icon: ArrowsRightLeftIcon, color: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30' },
        { label: 'Overdue Loans', value: stats.overdueLoans, icon: ExclamationTriangleIcon, color: stats.overdueLoans > 0 ? 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/30' : 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30', highlight: stats.overdueLoans > 0 },
        { label: 'Active Members', value: stats.activeMembers, icon: UsersIcon, color: 'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-900/30' },
        { label: 'Flagged Reviews', value: stats.flaggedReviews, icon: FlagIcon, color: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/30' },
      ]
    : []

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Admin Panel
        </h1>
        <button
          type="button"
          onClick={() => setAddBookOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <PlusIcon className="h-4 w-4" />
          Add Book
        </button>
      </div>

      {/* ─── Stats Cards ─── */}
      {statsQuery.isLoading && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />
          ))}
        </div>
      )}

      {statsQuery.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center dark:border-red-800 dark:bg-red-900/20">
          <p className="text-sm text-red-600 dark:text-red-400">Failed to load stats</p>
          <button type="button" onClick={() => statsQuery.refetch()} className="mt-2 text-sm font-medium text-red-700 underline dark:text-red-300">
            Retry
          </button>
        </div>
      )}

      {stats && (
        <motion.div
          className="grid grid-cols-2 gap-4 lg:grid-cols-3"
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
        >
          {statCards.map((card) => {
            const Icon = card.icon
            return (
              <motion.div
                key={card.label}
                variants={fadeUp}
                className={`rounded-xl border bg-white p-4 shadow-sm dark:bg-gray-950 ${
                  card.highlight
                    ? 'border-amber-300 dark:border-amber-700'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className={`inline-flex rounded-lg p-2 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {card.value.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
              </motion.div>
            )
          })}
        </motion.div>
      )}

      {/* ─── Loans per Day Chart ─── */}
      {stats && stats.loansLast7Days.length > 0 && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
          <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">
            Loans per Day (Last 7 Days)
          </h2>
          <div className="flex items-end gap-3" style={{ height: 180 }}>
            {stats.loansLast7Days.map((day) => {
              const heightPct = (day.count / maxBarValue) * 100
              const label = format(new Date(day.date), 'EEE')
              return (
                <div key={day.date} className="group flex flex-1 flex-col items-center gap-1">
                  <div className="relative w-full">
                    <div
                      className="mx-auto w-full max-w-10 rounded-t-lg bg-indigo-500 transition-all group-hover:bg-indigo-400 dark:bg-indigo-600 dark:group-hover:bg-indigo-500"
                      style={{ height: `${Math.max(4, (heightPct / 100) * 160)}px` }}
                    />
                    <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition group-hover:opacity-100 dark:bg-gray-100 dark:text-gray-900">
                      {day.count}
                    </div>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {label}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* ─── Overdue Loans Table ─── */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">
          Overdue Loans
        </h2>

        {overdueQuery.isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />
            ))}
          </div>
        )}

        {overdueQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center dark:border-red-800 dark:bg-red-900/20">
            <p className="text-sm text-red-600 dark:text-red-400">Failed to load overdue loans</p>
            <button type="button" onClick={() => overdueQuery.refetch()} className="mt-2 text-sm font-medium text-red-700 underline dark:text-red-300">
              Retry
            </button>
          </div>
        )}

        {overdueQuery.data && overdueQuery.data.content.length === 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-800 dark:bg-emerald-900/20">
            <CheckCircleIcon className="mx-auto h-10 w-10 text-emerald-500" />
            <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
              No overdue loans — everything is on track!
            </p>
          </div>
        )}

        {overdueQuery.data && overdueQuery.data.content.length > 0 && (
          <>
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/50">
                  <tr>
                    <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Book</th>
                    <th className="hidden px-4 py-3 font-medium text-gray-500 sm:table-cell dark:text-gray-400">Member</th>
                    <th className="hidden px-4 py-3 font-medium text-gray-500 md:table-cell dark:text-gray-400">Due Date</th>
                    <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Days Overdue</th>
                    <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Fine</th>
                    <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {overdueQuery.data.content.map((item: OverdueLoan) => {
                    const { loan } = item
                    const daysOverdue = Math.abs(loan.daysRemaining)
                    return (
                      <tr key={loan.id} className="bg-red-50/30 dark:bg-red-900/5">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {loan.book.coverImageUrl ? (
                              <img src={loan.book.coverImageUrl} alt="" className="h-8 w-6 rounded object-cover" />
                            ) : (
                              <div className="h-8 w-6 rounded bg-gray-200 dark:bg-gray-700" />
                            )}
                            <Link
                              to={`/books/${loan.book.id}`}
                              className="font-medium text-gray-900 hover:text-indigo-600 dark:text-gray-100 dark:hover:text-indigo-400"
                            >
                              {loan.book.title}
                            </Link>
                          </div>
                        </td>
                        <td className="hidden px-4 py-3 text-gray-600 sm:table-cell dark:text-gray-400">
                          {item.memberName}
                        </td>
                        <td className="hidden px-4 py-3 text-gray-600 md:table-cell dark:text-gray-400">
                          {format(new Date(loan.dueDate), 'MMM d, yyyy')}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-red-600 dark:text-red-400">
                            {daysOverdue} days
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                          ${(loan.overdueFine / 100).toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => markReturnedMutation.mutate(loan.id)}
                            disabled={markReturnedMutation.isPending}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                          >
                            Mark Returned
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {overdueQuery.data.totalPages > 1 && (
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  disabled={overduePage === 0}
                  onClick={() => setOverduePage((p) => p - 1)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 transition hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Previous
                </button>
                <span className="flex items-center text-sm text-gray-500">
                  {overduePage + 1} / {overdueQuery.data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={overduePage >= overdueQuery.data.totalPages - 1}
                  onClick={() => setOverduePage((p) => p + 1)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 transition hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ─── Add Book Modal ─── */}
      <AnimatePresence>
        {addBookOpen && (
          <AddBookPanel onClose={() => setAddBookOpen(false)} />
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/* ─────────────────── Add Book Side Panel ─────────────────── */

const AddBookPanel = ({ onClose }: { onClose: () => void }): JSX.Element => {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [_coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [authorSearch, setAuthorSearch] = useState('')
  const [selectedAuthorIds, setSelectedAuthorIds] = useState<string[]>([])
  const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>([])

  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    publisherId: '',
    publishedYear: new Date().getFullYear(),
    pageCount: 0,
    language: 'English',
    isbn: '',
  })

  const genresQuery = useQuery({
    queryKey: queryKeys.genres.all,
    queryFn: getGenres,
  })

  const authorsQuery = useQuery({
    queryKey: queryKeys.authors.all,
    queryFn: () => getAuthors(),
    staleTime: 5 * 60 * 1000,
  })

  const filteredAuthors = useMemo(() => {
    if (!authorsQuery.data) return []
    const q = authorSearch.toLowerCase()
    if (q.length < 2) return []
    return (authorsQuery.data as PaginatedResponse<Author>).content.filter(
      (a: Author) =>
        !selectedAuthorIds.includes(a.id) &&
        (`${a.firstName} ${a.lastName}`).toLowerCase().includes(q),
    )
  }, [authorsQuery.data, authorSearch, selectedAuthorIds])

  const createMutation = useMutation({
    mutationFn: (data: CreateBookRequest) => createBook(data),
    onSuccess: () => {
      toast.success('Book created!')
      queryClient.invalidateQueries({ queryKey: queryKeys.books.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats })
      onClose()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setCoverFile(file)
    const reader = new FileReader()
    reader.onload = () => setCoverPreview(reader.result as string)
    reader.readAsDataURL(file)
  }, [])

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    const [primaryAuthorId, ...additionalAuthorIds] = selectedAuthorIds
    const book: CreateBookRequest = {
      title: form.title,
      isbn: form.isbn,
      subtitle: form.subtitle || undefined,
      description: form.description || undefined,
      publishedYear: form.publishedYear,
      pageCount: form.pageCount || undefined,
      language: form.language,
      primaryAuthorId: primaryAuthorId ?? '',
      additionalAuthorIds: additionalAuthorIds.length > 0 ? additionalAuthorIds : undefined,
      genreIds: selectedGenreIds,
      publisherId: form.publisherId,
    }
    createMutation.mutate(book)
  }

  const getAuthorName = (authorId: string): string => {
    const data = authorsQuery.data as PaginatedResponse<Author> | undefined
    const author = data?.content.find((a: Author) => a.id === authorId)
    return author ? `${author.firstName} ${author.lastName}` : `Author #${authorId}`
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ x: 500 }}
        animate={{ x: 0 }}
        exit={{ x: 500 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl dark:bg-gray-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Add New Book</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Cover image */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Cover Image
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const file = e.dataTransfer.files[0]
                if (file) {
                  setCoverFile(file)
                  const reader = new FileReader()
                  reader.onload = () => setCoverPreview(reader.result as string)
                  reader.readAsDataURL(file)
                }
              }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-6 transition hover:border-indigo-400 dark:border-gray-700 dark:bg-gray-900"
            >
              {coverPreview ? (
                <img src={coverPreview} alt="Cover preview" className="h-32 rounded-lg object-contain" />
              ) : (
                <>
                  <PhotoIcon className="h-8 w-8 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Drag & drop or click to upload
                  </p>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Title */}
          <div>
            <label htmlFor="book-title" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Title *
            </label>
            <input
              id="book-title"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>

          {/* Subtitle */}
          <div>
            <label htmlFor="book-subtitle" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Subtitle
            </label>
            <input
              id="book-subtitle"
              value={form.subtitle}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>

          {/* Authors */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Authors
            </label>
            <input
              value={authorSearch}
              onChange={(e) => setAuthorSearch(e.target.value)}
              placeholder="Search authors…"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
            {filteredAuthors.length > 0 && (
              <div className="mt-1 max-h-32 overflow-y-auto rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
                {filteredAuthors.map((author: Author) => (
                  <button
                    key={author.id}
                    type="button"
                    onClick={() => {
                      setSelectedAuthorIds((ids) => [...ids, author.id])
                      setAuthorSearch('')
                    }}
                    className="block w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    {author.firstName} {author.lastName}
                  </button>
                ))}
              </div>
            )}
            {selectedAuthorIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedAuthorIds.map((id) => (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
                  >
                    {getAuthorName(id)}
                    <button
                      type="button"
                      onClick={() => setSelectedAuthorIds((ids) => ids.filter((i) => i !== id))}
                      className="ml-0.5 hover:text-red-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Genres */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Genres
            </label>
            <div className="max-h-36 space-y-1 overflow-y-auto">
              {genresQuery.data?.map((genre) => (
                <label key={genre.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={selectedGenreIds.includes(genre.id)}
                    onChange={() =>
                      setSelectedGenreIds((ids) =>
                        ids.includes(genre.id)
                          ? ids.filter((i) => i !== genre.id)
                          : [...ids, genre.id],
                      )
                    }
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 dark:border-gray-600"
                  />
                  {genre.name}
                </label>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="book-desc" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Description
            </label>
            <textarea
              id="book-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>

          {/* Publisher ID + Year row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="book-publisher" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Publisher ID
              </label>
              <input
                id="book-publisher"
                value={form.publisherId}
                onChange={(e) => setForm((f) => ({ ...f, publisherId: e.target.value }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
            </div>
            <div>
              <label htmlFor="book-year" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Year *
              </label>
              <input
                id="book-year"
                type="number"
                required
                value={form.publishedYear}
                onChange={(e) => setForm((f) => ({ ...f, publishedYear: Number(e.target.value) }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
            </div>
          </div>

          {/* Pages + Language + ISBN */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="book-pages" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Pages
              </label>
              <input
                id="book-pages"
                type="number"
                value={form.pageCount || ''}
                onChange={(e) => setForm((f) => ({ ...f, pageCount: Number(e.target.value) }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
            </div>
            <div>
              <label htmlFor="book-lang" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Language *
              </label>
              <input
                id="book-lang"
                required
                value={form.language}
                onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="book-isbn" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              ISBN *
            </label>
            <input
              id="book-isbn"
              required
              value={form.isbn}
              onChange={(e) => setForm((f) => ({ ...f, isbn: e.target.value }))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none ring-indigo-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={createMutation.isPending || !form.title}
              className="flex-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {createMutation.isPending ? 'Creating…' : 'Create Book'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}
