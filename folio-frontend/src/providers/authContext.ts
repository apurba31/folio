import { createContext, useContext } from 'react'
import { useAuthStore } from '../store/authStore'
import type { UserRole } from '../types/auth'

export interface UseAuthResult {
  profile: ReturnType<typeof useAuthStore.getState>['profile']
  isAuthenticated: boolean
  isLoading: boolean
  login: () => void
  logout: () => void
  hasRole: (role: UserRole) => boolean
  hasAnyRole: (...roles: UserRole[]) => boolean
  isAdmin: boolean
  isLibrarian: boolean
  isMember: boolean
  lastVisitedPath: string
}

export const AuthContext = createContext<UseAuthResult | null>(null)

export const useAuth = (): UseAuthResult => {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
