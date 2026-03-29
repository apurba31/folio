import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { Link, useNavigate } from 'react-router-dom'
import { UserRole } from '../types/auth'
import { getDisplayRole } from '../utils/auth.utils'

interface AccessDeniedProps {
  requiredRoles?: UserRole[]
}

export const AccessDenied = ({ requiredRoles }: AccessDeniedProps): JSX.Element => {
  const navigate = useNavigate()
  const requiredRoleText = requiredRoles?.length
    ? requiredRoles.map(getDisplayRole).join(' or ')
    : 'authorized role'

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center shadow-sm dark:border-amber-900/60 dark:bg-amber-950/30">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Access restricted</h1>
        <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">
          This page is available to: <span className="font-semibold">{requiredRoleText}</span>.
        </p>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          You can still explore the public catalog and discover your next great read.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Go back
          </button>
          <Link
            to="/catalog"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Browse Catalog
          </Link>
        </div>
      </div>
    </div>
  )
}
