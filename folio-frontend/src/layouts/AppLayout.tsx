import { useState } from 'react'
import type { ReactNode } from 'react'
import clsx from 'clsx'
import { useLocation } from 'react-router-dom'
import { Navbar } from '../components/Navbar/Navbar'
import { Sidebar } from '../components/Sidebar/Sidebar'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useUiStore } from '../store/uiStore'

interface AppLayoutProps {
  children: ReactNode
}

export const AppLayout = ({ children }: AppLayoutProps): JSX.Element => {
  const location = useLocation()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed)

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      {!isMobile && <Sidebar isMobile={false} isOpen onClose={() => undefined} />}
      {isMobile && (
        <Sidebar
          isMobile
          isOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
        />
      )}
      <div
        className={clsx(
          'flex flex-1 flex-col overflow-hidden transition-all duration-300',
          isMobile ? 'ml-0' : sidebarCollapsed ? 'ml-16' : 'ml-60',
        )}
      >
        <Navbar onMenuClick={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          {/*
            Avoid route-level opacity 0 → 1 + AnimatePresence mode="wait" here.
            That combo has left main content stuck invisible after auth redirects
            (same pathname key, nested exits). Sub-pages can still animate internally.
          */}
          <div
            key={location.pathname}
            className="min-h-full px-4 py-6 sm:px-6"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
