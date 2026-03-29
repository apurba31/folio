import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

type Theme = 'light' | 'dark'

interface UiState {
  sidebarCollapsed: boolean
  lastVisitedPath: string
  theme: Theme
  toggleSidebar: () => void
  setLastVisitedPath: (path: string) => void
  toggleTheme: () => void
}

const applyTheme = (theme: Theme): void => {
  if (typeof document === 'undefined') {
    return
  }
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      sidebarCollapsed: false,
      lastVisitedPath: '/',
      theme: 'light',
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setLastVisitedPath: (path) => set({ lastVisitedPath: path }),
      toggleTheme: () => {
        const nextTheme: Theme = get().theme === 'light' ? 'dark' : 'light'
        applyTheme(nextTheme)
        set({ theme: nextTheme })
      },
    }),
    {
      name: 'folio-ui',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        applyTheme(state?.theme ?? 'light')
      },
    },
  ),
)
