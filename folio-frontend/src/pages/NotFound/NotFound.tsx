import { Link } from 'react-router-dom'

export const NotFound = (): JSX.Element => {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <p className="text-sm font-semibold uppercase tracking-widest text-gray-400">404</p>
        <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
          The page you requested does not exist.
        </p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Back to home
        </Link>
      </div>
    </div>
  )
}
