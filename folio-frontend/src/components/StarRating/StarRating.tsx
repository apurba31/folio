import { useId, useState } from 'react'
import clsx from 'clsx'

interface StarRatingProps {
  rating: number
  size?: 'sm' | 'md' | 'lg'
  interactive?: boolean
  onRate?: (rating: number) => void
  showValue?: boolean
  count?: number
}

const sizeMap = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-6 h-6' } as const
const textSizeMap = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' } as const

const StarIcon = ({
  fill,
  className,
}: {
  fill: number
  className: string
}): JSX.Element => {
  // useId produces a stable, unique ID per component instance — safe to use
  // in SVG clipPath ids which must be unique within the document.
  const id = useId()
  const clipId = `star-clip-${id.replace(/:/g, '')}`

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width={24 * Math.min(1, Math.max(0, fill))} height="24" />
        </clipPath>
      </defs>
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill="#e5e7eb"
        className="dark:fill-gray-700"
      />
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill="#f59e0b"
        clipPath={`url(#${clipId})`}
      />
    </svg>
  )
}

export const StarRating = ({
  rating,
  size = 'md',
  interactive = false,
  onRate,
  showValue = true,
  count,
}: StarRatingProps): JSX.Element => {
  const [hoverRating, setHoverRating] = useState(0)
  const displayRating = interactive && hoverRating > 0 ? hoverRating : rating

  return (
    <div className="flex items-center gap-1" role={interactive ? 'radiogroup' : 'img'} aria-label={`Rating: ${rating} out of 5`}>
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.min(1, Math.max(0, displayRating - (star - 1)))
          return interactive ? (
            <button
              key={star}
              type="button"
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => onRate?.(star)}
              className="cursor-pointer p-0.5 transition hover:scale-110"
            >
              <StarIcon fill={fill} className={sizeMap[size]} />
            </button>
          ) : (
            <StarIcon key={star} fill={fill} className={sizeMap[size]} />
          )
        })}
      </div>
      {showValue && (
        <span className={clsx('font-medium text-gray-700 dark:text-gray-300', textSizeMap[size])}>
          {rating.toFixed(1)}
        </span>
      )}
      {count !== undefined && (
        <span className={clsx('text-gray-500 dark:text-gray-400', textSizeMap[size])}>
          ({count})
        </span>
      )}
    </div>
  )
}
