import clsx from 'clsx'

interface BookCardSkeletonProps {
  className?: string
}

export const BookCardSkeleton = ({
  className = '',
}: BookCardSkeletonProps): JSX.Element => {
  return (
    <div
      className={clsx(
        'rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950',
        className,
      )}
    >
      <div className="aspect-[2/3] w-full animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
      <div className="mt-3 h-4 w-16 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
      <div className="mt-2 h-4 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
      <div className="mt-1 h-4 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
      <div className="mt-1 h-3 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
      <div className="mt-2 flex items-center justify-between">
        <div className="h-3 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-5 w-16 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
      </div>
    </div>
  )
}
