import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react'
import { googleLogout, useGoogleOAuth } from '@react-oauth/google'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { getMeWithCredential } from '../api/users.api'
import { useAuthStore } from '../store/authStore'
import { useUiStore } from '../store/uiStore'
import { UserRole } from '../types/auth'
import { satisfiesRole } from '../utils/auth.utils'
import { getErrorMessage } from '../utils/http.utils'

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

const AuthContext = createContext<UseAuthResult | null>(null)

type GoogleAccountsId = {
  initialize: (config: Record<string, unknown>) => void
  prompt: (momentListener?: (notification: unknown) => void) => void
  cancel: () => void
}

const getGoogleAccountsId = (): GoogleAccountsId | undefined => {
  const w = window as Window & {
    google?: { accounts?: { id?: GoogleAccountsId } }
  }
  return w.google?.accounts?.id
}

/**
 * Owns Google Identity Services initialization exactly once. The previous pattern
 * (useGoogleLogin implicit + useGoogleOneTapLogin in every useAuth() consumer)
 * registered multiple GSI clients, causing FedCM errors and repeated
 * initialize() warnings. Also, implicit OAuth returns an access token, while
 * Spring expects a Google ID token JWT in the Authorization header — that
 * mismatch produced 401s.
 */
export const AuthProvider = ({ children }: { children: ReactNode }): JSX.Element => {
  const navigate = useNavigate()
  const { clientId, scriptLoadedSuccessfully } = useGoogleOAuth()
  const { credential, profile, isLoading, setSession, clearSession, setError, setLoading } =
    useAuthStore((state) => ({
      credential: state.credential,
      profile: state.profile,
      isLoading: state.isLoading,
      setSession: state.setSession,
      clearSession: state.clearSession,
      setError: state.setError,
      setLoading: state.setLoading,
    }))
  const lastVisitedPath = useUiStore((state) => state.lastVisitedPath)

  const navigateAfterCredentialRef = useRef(false)

  const establishSession = useCallback(
    async (idToken: string, shouldNavigate: boolean): Promise<void> => {
      setLoading(true)
      setError(null)
      try {
        const profileData = await getMeWithCredential(idToken)
        setSession(idToken, profileData)
        toast.success(`Welcome back, ${profileData.displayName}!`)
        if (shouldNavigate) {
          navigate(lastVisitedPath || '/dashboard')
        }
      } catch (error) {
        const message = getErrorMessage(error)
        setError(message)
        setLoading(false)
        toast.error(message)
      }
    },
    [lastVisitedPath, navigate, setError, setLoading, setSession],
  )

  useEffect(() => {
    const { credential: c, profile: p, clearSession: clear } = useAuthStore.getState()
    if (c === null && p !== null) {
      clear()
    }
  }, [])

  useEffect(() => {
    if (!scriptLoadedSuccessfully) {
      return
    }
    const idClient = getGoogleAccountsId()
    if (!idClient) {
      return
    }
    idClient.initialize({
      client_id: clientId,
      callback: async (credentialResponse: { credential?: string }) => {
        const token = credentialResponse?.credential
        if (!token) {
          setLoading(false)
          navigateAfterCredentialRef.current = false
          return
        }
        const shouldNavigate = navigateAfterCredentialRef.current
        navigateAfterCredentialRef.current = false
        await establishSession(token, shouldNavigate)
      },
      auto_select: false,
      cancel_on_tap_outside: true,
      use_fedcm_for_prompt: false,
      use_fedcm_for_button: false,
    })
    return () => {
      idClient.cancel()
    }
  }, [clientId, establishSession, scriptLoadedSuccessfully])

  const login = useCallback((): void => {
    navigateAfterCredentialRef.current = true
    // Do not set global isLoading here: the One Tap / prompt UI can end in many
    // moment types; missing a branch left isLoading true → ProtectedRoute stuck on
    // PageSkeleton (looks like a blank dark screen). Session loading uses establishSession only.
    const idClient = getGoogleAccountsId()
    if (!idClient) {
      toast.error('Google sign-in is not ready yet')
      navigateAfterCredentialRef.current = false
      return
    }
    idClient.prompt((notification: unknown) => {
      const n = notification as {
        isNotDisplayed?: () => boolean
        isSkippedMoment?: () => boolean
        isDismissedMoment?: () => boolean
      }
      const notShown = n?.isNotDisplayed?.() === true || n?.isSkippedMoment?.() === true
      const dismissed = n?.isDismissedMoment?.() === true
      if (notShown || dismissed) {
        setLoading(false)
        navigateAfterCredentialRef.current = false
      }
    })
  }, [setLoading])

  const logout = useCallback((): void => {
    googleLogout()
    clearSession()
    navigate('/')
    toast.success('Signed out successfully')
  }, [clearSession, navigate])

  const hasRole = useCallback(
    (requiredRole: UserRole): boolean => {
      if (!profile) {
        return false
      }
      return satisfiesRole(profile.role, requiredRole)
    },
    [profile],
  )

  const hasAnyRole = useCallback(
    (...roles: UserRole[]): boolean => {
      if (!profile) {
        return false
      }
      return roles.some((role) => satisfiesRole(profile.role, role))
    },
    [profile],
  )

  const isAdmin = profile?.role === UserRole.ADMIN
  const isLibrarian = profile ? hasRole(UserRole.LIBRARIAN) : false
  const isMember = credential !== null

  const value = useMemo(
    (): UseAuthResult => ({
      profile,
      isAuthenticated: credential !== null,
      isLoading,
      login,
      logout,
      hasRole,
      hasAnyRole,
      isAdmin,
      isLibrarian,
      isMember,
      lastVisitedPath,
    }),
    [
      credential,
      hasAnyRole,
      hasRole,
      isAdmin,
      isLibrarian,
      isLoading,
      isMember,
      lastVisitedPath,
      login,
      logout,
      profile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = (): UseAuthResult => {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
