import { useState } from 'react'
import { motion } from 'framer-motion'
import clsx from 'clsx'
import { BookCoverFallback } from '../BookCoverFallback/BookCoverFallback'

interface ImageWithFallbackProps {
  src: string | null | undefined
  alt: string
  width?: number
  height?: number
  className?: string
  fallbackTitle: string
}

export const ImageWithFallback = ({
  src,
  alt,
  width,
  height,
  className = '',
  fallbackTitle,
}: ImageWithFallbackProps): JSX.Element => {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  if (!src || error) {
    return (
      <BookCoverFallback
        title={fallbackTitle}
        className={clsx('aspect-[2/3] w-full rounded-lg', className)}
      />
    )
  }

  return (
    <div className={clsx('relative overflow-hidden rounded-lg', className)}>
      {!loaded && (
        <div className="absolute inset-0 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
      )}
      <motion.img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        initial={{ opacity: 0 }}
        animate={{ opacity: loaded ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className="aspect-[2/3] w-full rounded-lg object-cover"
      />
    </div>
  )
}
