export const PageSkeleton = (): JSX.Element => {
  return (
    <div className="flex h-screen animate-pulse overflow-hidden bg-gray-50 dark:bg-gray-900">
      <aside className="hidden w-60 shrink-0 border-r border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950 md:block">
        <div className="mb-4 h-8 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="space-y-3">
          <div className="h-9 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-9 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-9 rounded bg-gray-200 dark:bg-gray-800" />
        </div>
      </aside>
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="h-16 border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-950" />
        <main className="flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="h-8 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-28 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-28 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-28 rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        </main>
      </div>
    </div>
  )
}
