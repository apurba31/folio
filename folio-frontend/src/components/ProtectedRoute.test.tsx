import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ProtectedRoute } from './ProtectedRoute'
import { UserRole } from '../types/auth'

const mockUseAuth = vi.fn()
const mockSetLastVisitedPath = vi.fn()

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('../store/uiStore', () => ({
  useUiStore: (selector: (state: { setLastVisitedPath: typeof mockSetLastVisitedPath }) => unknown) =>
    selector({ setLastVisitedPath: mockSetLastVisitedPath }),
}))

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
  },
}))

const renderProtected = (requiredRoles?: UserRole[], initialPath = '/protected') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/protected"
          element={
            <ProtectedRoute requiredRoles={requiredRoles}>
              <div data-testid="protected-content">Secret Content</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div data-testid="login-page">Login Page</div>} />
      </Routes>
    </MemoryRouter>,
  )

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('redirects to /login when not authenticated', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      hasAnyRole: () => false,
    })

    renderProtected()
    expect(screen.getByTestId('login-page')).toBeInTheDocument()
  })

  it('saves current path before redirecting', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      hasAnyRole: () => false,
    })

    renderProtected()
    expect(mockSetLastVisitedPath).toHaveBeenCalledWith('/protected')
  })

  it('shows AccessDenied when wrong role', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      hasAnyRole: () => false,
    })

    renderProtected([UserRole.ADMIN])
    expect(screen.getByText('Access restricted')).toBeInTheDocument()
  })

  it('renders children when authenticated with correct role', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      hasAnyRole: () => true,
    })

    renderProtected([UserRole.MEMBER])
    expect(screen.getByTestId('protected-content')).toBeInTheDocument()
  })

  it('renders PageSkeleton when isLoading is true', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: true,
      hasAnyRole: () => false,
    })

    renderProtected()
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument()
    expect(screen.queryByTestId('login-page')).not.toBeInTheDocument()
  })
})
