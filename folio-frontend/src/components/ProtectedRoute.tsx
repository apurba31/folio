import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useUiStore } from '../store/uiStore'
import { UserRole } from '../types/auth'
import { AccessDenied } from './AccessDenied'
import { PageSkeleton } from './PageSkeleton'

interface ProtectedRouteProps {
  children: ReactNode
  requiredRoles?: UserRole[]
}

export const ProtectedRoute = ({
  children,
  requiredRoles,
}: ProtectedRouteProps): JSX.Element => {
  const { isAuthenticated, isLoading, hasAnyRole } = useAuth()
  const location = useLocation()
  const setLastVisitedPath = useUiStore((state) => state.setLastVisitedPath)

  if (isLoading) {
    return <PageSkeleton />
  }

  if (!isAuthenticated) {
    setLastVisitedPath(location.pathname)
    return <Navigate to="/login" replace />
  }

  if (requiredRoles && !hasAnyRole(...requiredRoles)) {
    return <AccessDenied requiredRoles={requiredRoles} />
  }

  // Avoid nesting AnimatePresence + motion (opacity 0 → 1) inside AppLayout's
  // animated main shell — same pathname key can leave inner content stuck invisible.
  return <>{children}</>
}
