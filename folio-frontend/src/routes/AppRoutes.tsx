import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AccessDenied } from '../components/AccessDenied'
import { PageSkeleton } from '../components/PageSkeleton'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { AppLayout } from '../layouts/AppLayout'
import { UserRole } from '../types/auth'

const Landing = lazy(() => import('../pages/Landing/Landing').then((m) => ({ default: m.Landing })))
const Login = lazy(() => import('../pages/Login/Login').then((m) => ({ default: m.Login })))
const Catalog = lazy(() => import('../pages/Catalog/Catalog').then((m) => ({ default: m.Catalog })))
const BookDetail = lazy(() =>
  import('../pages/BookDetail/BookDetail').then((m) => ({ default: m.BookDetail })),
)
const About = lazy(() => import('../pages/About/About').then((m) => ({ default: m.About })))
const AuthCallback = lazy(() =>
  import('../pages/AuthCallback/AuthCallback').then((m) => ({ default: m.AuthCallback })),
)
const Dashboard = lazy(() =>
  import('../pages/Dashboard/Dashboard').then((m) => ({ default: m.Dashboard })),
)
const MyLoans = lazy(() => import('../pages/MyLoans/MyLoans').then((m) => ({ default: m.MyLoans })))
const MyHolds = lazy(() => import('../pages/MyHolds/MyHolds').then((m) => ({ default: m.MyHolds })))
const ReadingLists = lazy(() =>
  import('../pages/ReadingLists/ReadingLists').then((m) => ({ default: m.ReadingLists })),
)
const ReadingListDetail = lazy(() =>
  import('../pages/ReadingListDetail/ReadingListDetail').then((m) => ({
    default: m.ReadingListDetail,
  })),
)
const Profile = lazy(() => import('../pages/Profile/Profile').then((m) => ({ default: m.Profile })))
const LoanManagement = lazy(() =>
  import('../pages/LoanManagement/LoanManagement').then((m) => ({ default: m.LoanManagement })),
)
const CopyManagement = lazy(() =>
  import('../pages/CopyManagement/CopyManagement').then((m) => ({ default: m.CopyManagement })),
)
const AdminPanel = lazy(() =>
  import('../pages/AdminPanel/AdminPanel').then((m) => ({ default: m.AdminPanel })),
)
const AdminStats = lazy(() =>
  import('../pages/AdminStats/AdminStats').then((m) => ({ default: m.AdminStats })),
)
const NotFound = lazy(() =>
  import('../pages/NotFound/NotFound').then((m) => ({ default: m.NotFound })),
)

const withLayout = (node: JSX.Element): JSX.Element => <AppLayout>{node}</AppLayout>

export const AppRoutes = (): JSX.Element => {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        <Route path="/" element={withLayout(<Landing />)} />
        <Route path="/catalog" element={withLayout(<Catalog />)} />
        <Route path="/books/:id" element={withLayout(<BookDetail />)} />
        <Route path="/about" element={withLayout(<About />)} />
        <Route path="/unauthorized" element={withLayout(<AccessDenied />)} />

        <Route
          path="/dashboard"
          element={withLayout(
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/loans"
          element={withLayout(
            <ProtectedRoute>
              <MyLoans />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/holds"
          element={withLayout(
            <ProtectedRoute>
              <MyHolds />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/reading-lists"
          element={withLayout(
            <ProtectedRoute>
              <ReadingLists />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/reading-lists/:id"
          element={withLayout(
            <ProtectedRoute>
              <ReadingListDetail />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/profile"
          element={withLayout(
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/manage/loans"
          element={withLayout(
            <ProtectedRoute requiredRoles={[UserRole.LIBRARIAN]}>
              <LoanManagement />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/manage/copies"
          element={withLayout(
            <ProtectedRoute requiredRoles={[UserRole.LIBRARIAN]}>
              <CopyManagement />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/admin"
          element={withLayout(
            <ProtectedRoute requiredRoles={[UserRole.ADMIN]}>
              <AdminPanel />
            </ProtectedRoute>,
          )}
        />
        <Route
          path="/admin/stats"
          element={withLayout(
            <ProtectedRoute requiredRoles={[UserRole.ADMIN]}>
              <AdminStats />
            </ProtectedRoute>,
          )}
        />
        <Route path="*" element={withLayout(<NotFound />)} />
      </Routes>
    </Suspense>
  )
}
