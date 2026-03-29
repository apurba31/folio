import { BellIcon } from '@heroicons/react/24/outline'

export const NotificationBell = (): JSX.Element => {
  return (
    <button
      type="button"
      aria-label="Notifications"
      className="relative rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
    >
      <BellIcon className="h-5 w-5" />
      <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
        0
      </span>
    </button>
  )
}
