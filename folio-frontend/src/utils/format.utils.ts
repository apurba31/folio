import { format, formatDistanceToNow, differenceInDays, parseISO } from 'date-fns'
import type { LoanUrgency } from '../types/api'

/**
 * Formats an ISO date string into a human-readable date.
 *
 * @example formatDate('2026-03-28T10:00:00Z') → "Mar 28, 2026"
 */
export const formatDate = (dateStr: string): string => {
  return format(parseISO(dateStr), 'MMM d, yyyy')
}

/**
 * Formats an ISO date string into a relative time description.
 *
 * @example formatRelativeDate('2026-03-26T10:00:00Z') → "2 days ago"
 */
export const formatRelativeDate = (dateStr: string): string => {
  return formatDistanceToNow(parseISO(dateStr), { addSuffix: true })
}

/**
 * Computes due-date urgency for a loan.
 *
 * - OVERDUE: past due date
 * - SOON: due within 3 days
 * - OK: more than 3 days remaining
 */
export const formatDueDate = (
  dueDateStr: string,
): { label: string; urgency: LoanUrgency } => {
  const dueDate = parseISO(dueDateStr)
  const now = new Date()
  const daysUntilDue = differenceInDays(dueDate, now)

  if (daysUntilDue < 0) {
    return {
      label: `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) === 1 ? '' : 's'}`,
      urgency: 'OVERDUE' as LoanUrgency,
    }
  }

  if (daysUntilDue <= 3) {
    return {
      label: daysUntilDue === 0 ? 'Due today' : `Due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}`,
      urgency: 'SOON' as LoanUrgency,
    }
  }

  return {
    label: `Due ${format(dueDate, 'MMM d')}`,
    urgency: 'OK' as LoanUrgency,
  }
}

/**
 * Formats a cent amount into a dollar string.
 *
 * @example formatCents(75) → "$0.75"
 * @example formatCents(150) → "$1.50"
 */
export const formatCents = (cents: number): string => {
  return `$${(cents / 100).toFixed(2)}`
}

/**
 * Truncates text at a word boundary and appends "...".
 *
 * @example truncate("Hello beautiful world", 10) → "Hello..."
 */
export const truncate = (text: string, maxLen: number): string => {
  if (text.length <= maxLen) return text

  const truncated = text.slice(0, maxLen)
  const lastSpace = truncated.lastIndexOf(' ')

  if (lastSpace > 0) {
    return truncated.slice(0, lastSpace) + '...'
  }

  return truncated + '...'
}

const COVER_PALETTE = [
  '#1e3a5f', // deep navy
  '#2d5a3d', // forest green
  '#722f37', // burgundy
  '#4a5568', // slate blue
  '#c05621', // terracotta
  '#553c9a', // deep purple
  '#285e61', // teal
  '#c4510e', // burnt orange
] as const

/**
 * Simple djb2 hash for deterministic string → number mapping.
 */
export const hashString = (str: string): number => {
  let hash = 5381
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i)
  }
  return hash >>> 0
}

/**
 * Generates a deterministic hex color from a book title.
 * Uses a curated palette of 8 tasteful colors so covers
 * without images still look intentional.
 *
 * @example generateBookCoverColor("1984") → "#722f37"
 */
export const generateBookCoverColor = (title: string): string => {
  const index = hashString(title) % COVER_PALETTE.length
  return COVER_PALETTE[index]
}
