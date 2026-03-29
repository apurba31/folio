import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { queryClient } from '../lib/queryClient'
import { AuthState, MemberProfile } from '../types/auth'

interface AuthActions {
  setSession: (credential: string, profile: MemberProfile) => void
  clearSession: () => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

type AuthStore = AuthState & AuthActions

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      credential: null,
      profile: null,
      isLoading: false,
      error: null,
      setSession: (credential, profile) => {
        set({
          credential,
          profile,
          isLoading: false,
          error: null,
        })
      },
      clearSession: () => {
        set({
          credential: null,
          profile: null,
          isLoading: false,
          error: null,
        })
        queryClient.clear()
      },
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
    }),
    {
      name: 'folio-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ profile: state.profile }),
    },
  ),
)

// Storing the credential in sessionStorage would expose it to XSS.
// Keeping it in memory means attackers who inject JS can only steal
// it during the current session - it is not persisted to any storage.
// Profile data is not a secret and safe to sessionStorage.

export const selectIsAuthenticated = (state: AuthStore): boolean =>
  state.credential !== null
