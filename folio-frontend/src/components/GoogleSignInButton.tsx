import { motion } from 'framer-motion'
import clsx from 'clsx'
import { useAuth } from '../hooks/useAuth'

interface GoogleSignInButtonProps {
  fullWidth?: boolean
  className?: string
}

const Spinner = (): JSX.Element => (
  <div
    className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-700"
    aria-hidden="true"
  />
)

const GoogleMark = (): JSX.Element => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.31h6.46a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.55-5.16 3.55-8.68Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3.01c-1.08.72-2.47 1.14-4.06 1.14-3.12 0-5.76-2.1-6.7-4.93H1.29v3.1A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.3A7.2 7.2 0 0 1 4.93 12c0-.8.14-1.57.37-2.3V6.6H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.4l4.01-3.1Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.6 4.58 1.8l3.44-3.43C17.95 1.18 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4.01 3.1c.95-2.83 3.59-4.93 6.7-4.93Z"
    />
  </svg>
)

export const GoogleSignInButton = ({
  fullWidth = false,
  className,
}: GoogleSignInButtonProps): JSX.Element => {
  const { login, isLoading } = useAuth()

  return (
    <motion.button
      type="button"
      aria-label="Continue with Google"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      onClick={login}
      disabled={isLoading}
      className={clsx(
        'inline-flex items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-800 shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-50',
        fullWidth ? 'w-full' : 'w-auto',
        className,
      )}
    >
      <span className="flex h-5 w-5 items-center justify-center">
        {isLoading ? <Spinner /> : <GoogleMark />}
      </span>
      <span className="text-center">Continue with Google</span>
    </motion.button>
  )
}
