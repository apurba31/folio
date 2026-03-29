import { useEffect, useState } from 'react'

export const useMediaQuery = (query: string): boolean => {
  const getMatches = (): boolean => {
    if (typeof window === 'undefined') {
      return false
    }
    return window.matchMedia(query).matches
  }

  // Initialise from the lazy initializer so the first render is already correct.
  // The effect only subscribes to future changes — no synchronous setState inside it.
  const [matches, setMatches] = useState<boolean>(getMatches)

  useEffect(() => {
    const mediaQuery = window.matchMedia(query)
    const listener = (event: MediaQueryListEvent): void => {
      setMatches(event.matches)
    }
    // Subscribe to future changes only. The initial value is already correct
    // from the useState(getMatches) lazy initializer above.
    mediaQuery.addEventListener('change', listener)
    return () => mediaQuery.removeEventListener('change', listener)
  }, [query])

  return matches
}
