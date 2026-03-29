import { Fragment, type ComponentType, type SVGProps } from 'react'
import {
  ArrowsRightLeftIcon,
  BookOpenIcon,
  BuildingLibraryIcon,
  ChartBarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  Cog6ToothIcon,
  HomeIcon,
  InformationCircleIcon,
  ListBulletIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useUiStore } from '../../store/uiStore'
interface SidebarProps {
  isMobile: boolean
  isOpen: boolean
  onClose: () => void
}

interface NavItem {
  label: string
  to: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
}

const sectionClassName = 'mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500'

const NavItemLink = ({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  collapsed: boolean
  onNavigate: () => void
}): JSX.Element => {
  const Icon = item.icon
  const location = useLocation()
  const isActive = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      aria-label={item.label}
      className={clsx(
        'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition duration-150',
        isActive
          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
          : 'text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800',
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span>{item.label}</span>}
      {collapsed && (
        <span className="pointer-events-none absolute left-full top-1/2 z-30 ml-2 hidden -translate-y-1/2 rounded-md bg-gray-900 px-2 py-1 text-xs text-white group-hover:block">
          {item.label}
        </span>
      )}
    </NavLink>
  )
}

export const Sidebar = ({ isMobile, isOpen, onClose }: SidebarProps): JSX.Element => {
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin, isLibrarian, profile, login } = useAuth()
  const { sidebarCollapsed, toggleSidebar } = useUiStore((state) => ({
    sidebarCollapsed: state.sidebarCollapsed,
    toggleSidebar: state.toggleSidebar,
  }))

  const discover: NavItem[] = [
    { icon: BookOpenIcon, label: 'Catalog', to: '/catalog' },
    { icon: InformationCircleIcon, label: 'About', to: '/about' },
  ]
  const myLibrary: NavItem[] = [
    { icon: HomeIcon, label: 'Dashboard', to: '/dashboard' },
    { icon: ClipboardDocumentListIcon, label: 'My Loans', to: '/loans' },
    { icon: ClockIcon, label: 'My Holds', to: '/holds' },
    { icon: ListBulletIcon, label: 'Reading Lists', to: '/reading-lists' },
  ]
  const manage: NavItem[] = [
    { icon: ArrowsRightLeftIcon, label: 'Loan Management', to: '/manage/loans' },
    { icon: BuildingLibraryIcon, label: 'Manage Copies', to: '/manage/copies' },
  ]
  const admin: NavItem[] = [
    { icon: Cog6ToothIcon, label: 'Admin Panel', to: '/admin' },
    { icon: ChartBarIcon, label: 'System Stats', to: '/admin/stats' },
  ]

  const collapsed = isMobile ? false : sidebarCollapsed

  /** API / claims may omit displayName; never call string methods on undefined. */
  const profileLabel =
    profile != null
      ? profile.displayName?.trim() || profile.email?.trim() || 'Member'
      : ''
  const profileInitial =
    profileLabel.length > 0 ? profileLabel.charAt(0).toUpperCase() : '?'

  const body = (
    <motion.aside
      layout={!isMobile}
      transition={{ type: 'spring', stiffness: 280, damping: 32 }}
      className={clsx(
        'flex h-full flex-col border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950',
        !isMobile && 'fixed inset-y-0 left-0 z-40',
        isMobile ? 'w-60' : collapsed ? 'w-16' : 'w-60',
      )}
    >
      <div className="flex items-center justify-between px-3 py-3">
        <span
          className={clsx(
            'text-xs font-semibold uppercase tracking-wide text-gray-500',
            collapsed && 'sr-only',
          )}
        >
          Navigation
        </span>
        {isMobile && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-3">
        <p className={sectionClassName}>{collapsed ? '' : 'Discover'}</p>
        <div className="mt-2 space-y-1">
          {discover.map((item) => (
            <NavItemLink
              key={item.to}
              item={item}
              collapsed={collapsed}
              onNavigate={isMobile ? onClose : () => undefined}
            />
          ))}
        </div>

        {isAuthenticated && (
          <Fragment>
            <p className={sectionClassName}>{collapsed ? '' : 'My Library'}</p>
            <div className="mt-2 space-y-1">
              {myLibrary.map((item) => (
                <NavItemLink
                  key={item.to}
                  item={item}
                  collapsed={collapsed}
                  onNavigate={isMobile ? onClose : () => undefined}
                />
              ))}
            </div>
          </Fragment>
        )}

        {isLibrarian && (
          <Fragment>
            <p className={sectionClassName}>{collapsed ? '' : 'Manage'}</p>
            <div className="mt-2 space-y-1">
              {manage.map((item) => (
                <NavItemLink
                  key={item.to}
                  item={item}
                  collapsed={collapsed}
                  onNavigate={isMobile ? onClose : () => undefined}
                />
              ))}
            </div>
          </Fragment>
        )}

        {isAdmin && (
          <Fragment>
            <p className={sectionClassName}>{collapsed ? '' : 'Admin'}</p>
            <div className="mt-2 space-y-1">
              {admin.map((item) => (
                <NavItemLink
                  key={item.to}
                  item={item}
                  collapsed={collapsed}
                  onNavigate={isMobile ? onClose : () => undefined}
                />
              ))}
            </div>
          </Fragment>
        )}
      </nav>

      <div className="border-t border-gray-200 p-2 dark:border-gray-800">
        {isAuthenticated && profile ? (
          <button
            type="button"
            aria-label="View profile"
            onClick={() => {
              navigate('/profile')
              if (isMobile) {
                onClose()
              }
            }}
            className="flex w-full items-center gap-2 rounded-lg p-2 transition hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={`${profileLabel} avatar`}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                {profileInitial}
              </span>
            )}
            {!collapsed && (
              <span className="truncate text-sm font-medium text-gray-700 dark:text-gray-200">
                {profileLabel}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            aria-label="Sign in"
            onClick={login}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            {collapsed ? 'In' : 'Sign In'}
          </button>
        )}
        {!isMobile && (
          <button
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={toggleSidebar}
            className="mt-2 flex w-full items-center justify-center rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            {collapsed ? <ChevronRightIcon className="h-5 w-5" /> : <ChevronLeftIcon className="h-5 w-5" />}
          </button>
        )}
      </div>
    </motion.aside>
  )

  if (!isMobile) {
    return body
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex bg-black/40 md:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            exit={{ x: -260 }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            onClick={(event) => event.stopPropagation()}
          >
            {body}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
