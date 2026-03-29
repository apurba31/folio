import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { getHours, differenceInDays, formatDistanceToNow, format } from 'date-fns'
import toast from 'react-hot-toast'
import {
  BookOpenIcon,
  ClockIcon,
  QueueListIcon,
  ListBulletIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline'
import { useAuth } from '../../hooks/useAuth'
import { getMyLoans, returnBook } from '../../api/loans.api'
import { getMyHolds, cancelHold } from '../../api/holds.api'
import { getMyLists } from '../../api/readingLists.api'
import { queryKeys } from '../../lib/queryKeys'
import { getErrorMessage } from '../../utils/http.utils'
import { getDisplayRole } from '../../utils/auth.utils'
import type { HoldStatus } from '../../types/api'

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 28 } },
}

const getGreeting = (): string => {
  const hour = getHours(new Date())
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export const Dashboard = (): JSX.Element => {
  const { profile } = useAuth()
  const queryClient = useQueryClient()

  const loansQuery = useQuery({
    queryKey: queryKeys.loans.my,
    queryFn: getMyLoans,
  })

  const holdsQuery = useQuery({
    queryKey: queryKeys.holds.my,
    queryFn: getMyHolds,
  })

  const listsQuery = useQuery({
    queryKey: queryKeys.readingLists.my,
    queryFn: getMyLists,
  })

  const returnMutation = useMutation({
    mutationFn: returnBook,
    onSuccess: () => {
      toast.success('Book returned!')
      queryClient.invalidateQueries({ queryKey: queryKeys.loans.my })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const cancelHoldMutation = useMutation({
    mutationFn: cancelHold,
    onSuccess: () => {
      toast.success('Hold cancelled')
      queryClient.invalidateQueries({ queryKey: queryKeys.holds.my })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const activeLoans = useMemo(
    () => loansQuery.data?.filter((l) => !l.returnedAt) ?? [],
    [loansQuery.data],
  )

  const dueSoonCount = useMemo(() => {
    const now = new Date()
    return activeLoans.filter((l) => {
      const days = differenceInDays(new Date(l.dueDate), now)
      return days >= 0 && days <= 3
    }).length
  }, [activeLoans])

  const activeHolds = useMemo(
    () => holdsQuery.data?.filter((h) => (h.status as HoldStatus) === 'ACTIVE') ?? [],
    [holdsQuery.data],
  )

  const recentReturns = useMemo(
    () =>
      (loansQuery.data ?? [])
        .filter((l) => l.returnedAt)
        .sort((a, b) => new Date(b.returnedAt!).getTime() - new Date(a.returnedAt!).getTime())
        .slice(0, 5),
    [loansQuery.data],
  )

  const statsCards = [
    {
      label: 'Active Loans',
      value: activeLoans.length,
      icon: BookOpenIcon,
      color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-900/30',
    },
    {
      label: 'Due Soon',
      value: dueSoonCount,
      icon: ClockIcon,
      color:
        dueSoonCount > 0
          ? 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/30'
          : 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30',
    },
    {
      label: 'Holds Waiting',
      value: activeHolds.length,
      icon: QueueListIcon,
      color: 'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-900/30',
    },
    {
      label: 'Reading Lists',
      value: listsQuery.data?.length ?? 0,
      icon: ListBulletIcon,
      color: 'text-cyan-600 bg-cyan-50 dark:text-cyan-400 dark:bg-cyan-900/30',
    },
  ]

  const isLoading = loansQuery.isLoading || holdsQuery.isLoading || listsQuery.isLoading

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="space-y-8"
    >
      {/* ─── Welcome Header ─── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 sm:text-3xl">
          {getGreeting()}, {profile?.displayName?.split(' ')[0] ?? 'Reader'}
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
          <span>{format(new Date(), 'EEEE, MMMM d, yyyy')}</span>
          {profile && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
              {getDisplayRole(profile.role)}
              {profile.membershipTier !== 'BASIC' && ` · ${profile.membershipTier}`}
            </span>
          )}
        </div>
      </div>

      {/* ─── Stats Cards ─── */}
      <motion.div
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
      >
        {statsCards.map((card) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.label}
              variants={fadeUp}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-lg p-2 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowTrendingUpIcon className="h-4 w-4 text-gray-300 dark:text-gray-700" />
              </div>
              <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-100">
                {isLoading ? (
                  <span className="inline-block h-7 w-10 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                ) : (
                  card.value
                )}
              </p>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
            </motion.div>
          )
        })}
      </motion.div>

      {/* ─── Current Loans ─── */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">
          Current Loans
        </h2>

        {loansQuery.isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />
            ))}
          </div>
        )}

        {loansQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center dark:border-red-800 dark:bg-red-900/20">
            <p className="text-sm text-red-600 dark:text-red-400">Failed to load loans</p>
            <button
              type="button"
              onClick={() => loansQuery.refetch()}
              className="mt-2 text-sm font-medium text-red-700 underline dark:text-red-300"
            >
              Retry
            </button>
          </div>
        )}

        {activeLoans.length === 0 && !loansQuery.isLoading && !loansQuery.isError && (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-950">
            <BookOpenIcon className="mx-auto h-10 w-10 text-gray-300 dark:text-gray-600" />
            <p className="mt-2 text-sm font-medium text-gray-600 dark:text-gray-400">
              No active loans
            </p>
            <Link
              to="/catalog"
              className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Browse the catalog
            </Link>
          </div>
        )}

        {activeLoans.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/50">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Book</th>
                  <th className="hidden px-4 py-3 font-medium text-gray-500 sm:table-cell dark:text-gray-400">Due Date</th>
                  <th className="hidden px-4 py-3 font-medium text-gray-500 md:table-cell dark:text-gray-400">Progress</th>
                  <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
                  <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {activeLoans.map((loan) => {
                  const now = new Date()
                  const due = new Date(loan.dueDate)
                  const borrowed = new Date(loan.loanedAt)
                  const daysRemaining = differenceInDays(due, now)
                  const totalDays = differenceInDays(due, borrowed)
                  const elapsed = differenceInDays(now, borrowed)
                  const progress = totalDays > 0 ? Math.min(100, Math.round((elapsed / totalDays) * 100)) : 100
                  const isOverdue = daysRemaining < 0
                  const isDueSoon = daysRemaining >= 0 && daysRemaining <= 3

                  return (
                    <tr
                      key={loan.id}
                      className={
                        isOverdue
                          ? 'bg-red-50/50 dark:bg-red-900/10'
                          : isDueSoon
                            ? 'bg-amber-50/50 dark:bg-amber-900/10'
                            : ''
                      }
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {loan.book.coverImageUrl ? (
                            <img
                              src={loan.book.coverImageUrl}
                              alt=""
                              className="h-8 w-6 rounded object-cover"
                            />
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
                        {format(due, 'MMM d, yyyy')}
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOverdue
                                  ? 'bg-red-500'
                                  : isDueSoon
                                    ? 'bg-amber-500'
                                    : 'bg-indigo-500'
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {daysRemaining >= 0 ? `${daysRemaining}d left` : `${Math.abs(daysRemaining)}d over`}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                            <ExclamationTriangleIcon className="h-3 w-3" />
                            OVERDUE
                          </span>
                        ) : isDueSoon ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                            <ClockIcon className="h-3 w-3" />
                            DUE SOON
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                            <CheckCircleIcon className="h-3 w-3" />
                            Active
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => returnMutation.mutate(loan.id)}
                          disabled={returnMutation.isPending}
                          className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          Return
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ─── My Holds ─── */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">
          My Holds
        </h2>

        {holdsQuery.isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />
            ))}
          </div>
        )}

        {activeHolds.length === 0 && !holdsQuery.isLoading && (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-950">
            <QueueListIcon className="mx-auto h-8 w-8 text-gray-300 dark:text-gray-600" />
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              No holds — if a book is unavailable, you can join the waitlist.
            </p>
          </div>
        )}

        {activeHolds.length > 0 && (
          <div className="space-y-2">
            {activeHolds.map((hold) => (
              <div
                key={hold.id}
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-950"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/books/${hold.book.id}`}
                    className="font-medium text-gray-900 hover:text-indigo-600 dark:text-gray-100 dark:hover:text-indigo-400"
                  >
                    {hold.book.title}
                  </Link>
                  <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400">
                    {hold.book.genres[0] && <span>{hold.book.genres[0].name}</span>}
                    <span>Position #{hold.queuePosition}</span>
                    <span>Placed {format(new Date(hold.placedAt), 'MMM d, yyyy')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => cancelHoldMutation.mutate(hold.id)}
                  disabled={cancelHoldMutation.isPending}
                  className="ml-4 shrink-0 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ─── Reading Activity ─── */}
      {recentReturns.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">
            Recent Activity
          </h2>
          <div className="space-y-2">
            {recentReturns.map((loan) => (
              <div
                key={loan.id}
                className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-950"
              >
                <CheckCircleIcon className="h-5 w-5 shrink-0 text-emerald-500" />
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  You returned{' '}
                  <Link
                    to={`/books/${loan.book.id}`}
                    className="font-medium text-gray-900 hover:text-indigo-600 dark:text-gray-100 dark:hover:text-indigo-400"
                  >
                    {loan.book.title}
                  </Link>
                </p>
                <span className="ml-auto shrink-0 text-xs text-gray-400">
                  {formatDistanceToNow(new Date(loan.returnedAt!), { addSuffix: true })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  )
}
