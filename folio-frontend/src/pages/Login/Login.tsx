import { motion } from 'framer-motion'
import { Navigate, Link } from 'react-router-dom'
import { GoogleSignInButton } from '../../components/GoogleSignInButton'
import { useAuth } from '../../hooks/useAuth'
import { FolioLogo } from '../../components/Navbar/FolioLogo'

const BooksIllustration = (): JSX.Element => (
  <svg viewBox="0 0 700 500" className="h-auto w-full" role="img" aria-label="Decorative books illustration">
    <rect width="700" height="500" fill="#FFF8ED" />
    <circle cx="550" cy="110" r="68" fill="#FDE68A" opacity="0.5" />
    <circle cx="120" cy="400" r="90" fill="#BFDBFE" opacity="0.45" />
    <rect x="110" y="160" width="460" height="220" rx="22" fill="#102A43" opacity=".08" />
    <rect x="150" y="220" width="330" height="42" rx="10" fill="#1E3A8A" />
    <rect x="170" y="175" width="295" height="45" rx="10" fill="#F59E0B" />
    <rect x="185" y="262" width="280" height="40" rx="10" fill="#0F172A" />
    <rect x="205" y="304" width="260" height="38" rx="10" fill="#7C3AED" />
    <rect x="140" y="350" width="365" height="18" rx="9" fill="#111827" opacity=".2" />
  </svg>
)

export const Login = (): JSX.Element => {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-white dark:from-gray-950 dark:to-gray-900">
      <div className="mx-auto grid min-h-screen w-full max-w-7xl grid-cols-1 md:grid-cols-5">
        <section className="flex flex-col justify-center p-8 md:col-span-3 md:p-12">
          <BooksIllustration />
          <p className="mt-8 text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Every great story begins with a search.
          </p>
          <p className="mt-3 max-w-xl text-sm text-gray-600 dark:text-gray-300">
            Folio helps readers discover new books while giving libraries a faster way to manage
            loans, holds, and curated reading lists.
          </p>
        </section>
        <section className="flex items-center justify-center p-6 md:col-span-2 md:p-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-lg dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="mb-6 flex flex-col items-center text-center">
              <FolioLogo className="h-14 w-auto" />
              <h1 className="mt-4 text-2xl font-bold text-gray-900 dark:text-gray-50">
                Welcome to Folio
              </h1>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                Sign in to manage loans, holds, and reading lists.
              </p>
            </div>

            <GoogleSignInButton fullWidth />

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
              <span className="text-xs uppercase tracking-wider text-gray-400">or</span>
              <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
            </div>

            <Link
              to="/catalog"
              className="block text-center text-sm font-medium text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400"
            >
              Browse as guest -
              {'>'}
            </Link>

            <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
              By continuing, you agree to our upcoming privacy and data-use policies.
            </p>
          </motion.div>
        </section>
      </div>
    </div>
  )
}
