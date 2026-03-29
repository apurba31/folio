import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
  XMarkIcon,
  ChevronDownIcon,
  ArrowLeftStartOnRectangleIcon,
} from '@heroicons/react/24/outline'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useUiStore } from '../../store/uiStore'
import { GoogleSignInButton } from '../GoogleSignInButton'
import { FolioLogo } from './FolioLogo'
import { NotificationBell } from './NotificationBell'

const getInitials = (name: string): string => {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((chunk) => chunk[0]?.toUpperCase() ?? '')
    .join('')
}

export const Navbar = ({ onMenuClick }: { onMenuClick?: () => void }): JSX.Element => {
  const navigate = useNavigate()
  const { profile, isAuthenticated, logout } = useAuth()
  const { sidebarCollapsed, theme, toggleTheme } = useUiStore((state) => ({
    sidebarCollapsed: state.sidebarCollapsed,
    theme: state.theme,
    toggleTheme: state.toggleTheme,
  }))
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocumentClick)
    return () => document.removeEventListener('mousedown', onDocumentClick)
  }, [])

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const q = debouncedQuery.trim()
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog')
  }

  const avatarFallback = useMemo(() => {
    return getInitials(profile?.displayName ?? 'Folio User')
  }, [profile?.displayName])

  return (
    <header className="border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-950/90 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Open sidebar"
            onClick={onMenuClick}
            className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 md:hidden dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <Link to="/" className="flex items-center gap-2" aria-label="Go to Folio home">
            <FolioLogo className="h-8 w-auto" />
            {!sidebarCollapsed && (
              <span className="hidden text-lg font-bold text-gray-900 sm:inline dark:text-gray-100">
                Folio
              </span>
            )}
          </Link>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="hidden max-w-xl flex-1 items-center sm:flex"
          role="search"
          aria-label="Catalog search"
        >
          <div className="relative w-full">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search books, authors, or topics"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-10 pr-10 text-sm text-gray-900 outline-none ring-indigo-400 transition placeholder:text-gray-400 focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-50"
              aria-label="Search catalog"
            />
            {query.length > 0 && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  setDebouncedQuery('')
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-500 transition hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>

        <div className="flex items-center gap-2 sm:gap-3">
          {!isAuthenticated ? (
            <GoogleSignInButton />
          ) : (
            <>
              <button
                type="button"
                aria-label="Toggle theme"
                onClick={toggleTheme}
                className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                {theme === 'dark' ? (
                  <SunIcon className="h-5 w-5" />
                ) : (
                  <MoonIcon className="h-5 w-5" />
                )}
              </button>
              <NotificationBell />

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  aria-label="Open user menu"
                  onClick={() => setIsMenuOpen((open) => !open)}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 p-1.5 pr-2 text-left transition hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                >
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={`${profile.displayName} avatar`}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                      {avatarFallback}
                    </span>
                  )}
                  <ChevronDownIcon className="h-4 w-4 text-gray-500" />
                </button>

                <AnimatePresence>
                  {isMenuOpen && profile && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                      className="pointer-events-auto absolute right-0 z-40 mt-2 w-64 rounded-xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-900"
                    >
                      <div className="px-3 py-2">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {profile.displayName}
                        </p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {profile.email}
                        </p>
                      </div>
                      <div className="my-1 h-px bg-gray-200 dark:bg-gray-700" />
                      <div className="space-y-1 p-1 text-sm">
                        <Link
                          to="/dashboard"
                          onClick={() => setIsMenuOpen(false)}
                          className="block rounded-lg px-3 py-2 text-gray-700 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                          My Dashboard
                        </Link>
                        <Link
                          to="/loans"
                          onClick={() => setIsMenuOpen(false)}
                          className="block rounded-lg px-3 py-2 text-gray-700 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                          My Loans
                        </Link>
                        <Link
                          to="/profile"
                          onClick={() => setIsMenuOpen(false)}
                          className="block rounded-lg px-3 py-2 text-gray-700 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                          My Profile
                        </Link>
                      </div>
                      <div className="my-1 h-px bg-gray-200 dark:bg-gray-700" />
                      <button
                        type="button"
                        aria-label="Sign out"
                        onClick={logout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <ArrowLeftStartOnRectangleIcon className="h-4 w-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
