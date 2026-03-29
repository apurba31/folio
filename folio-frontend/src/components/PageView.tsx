interface PageViewProps {
  title: string
  description: string
}

export const PageView = ({ title, description }: PageViewProps): JSX.Element => {
  return (
    <section className="mx-auto max-w-5xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{title}</h1>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{description}</p>
    </section>
  )
}
