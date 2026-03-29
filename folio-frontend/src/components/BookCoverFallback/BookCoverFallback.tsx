const PALETTE = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f97316', '#eab308', '#22c55e', '#06b6d4',
] as const

const hashString = (str: string): number => {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

const abbreviate = (title: string): string => {
  const words = title.trim().split(/\s+/)
  if (words.length <= 2) return title
  return words.slice(0, 3).join(' ') + '…'
}

interface BookCoverFallbackProps {
  title: string
  className?: string
}

export const BookCoverFallback = ({
  title,
  className = '',
}: BookCoverFallbackProps): JSX.Element => {
  const hash = hashString(title)
  const bg = PALETTE[hash % PALETTE.length]
  const darkerBg = PALETTE[(hash + 3) % PALETTE.length]
  const short = abbreviate(title)

  return (
    <svg
      viewBox="0 0 200 300"
      className={className}
      role="img"
      aria-label={`Cover placeholder for ${title}`}
    >
      <rect width="200" height="300" rx="4" fill={bg} />
      <rect x="0" y="0" width="24" height="300" fill={darkerBg} opacity="0.4" />
      <line x1="24" y1="0" x2="24" y2="300" stroke="white" strokeWidth="0.5" opacity="0.3" />
      <line x1="28" y1="0" x2="28" y2="300" stroke="white" strokeWidth="0.3" opacity="0.2" />
      <rect x="40" y="80" width="120" height="2" rx="1" fill="white" opacity="0.2" />
      <rect x="40" y="218" width="120" height="2" rx="1" fill="white" opacity="0.2" />
      <text
        x="100"
        y="155"
        textAnchor="middle"
        fill="white"
        fontSize="16"
        fontFamily="Georgia, serif"
        fontWeight="bold"
        opacity="0.9"
      >
        {short.length > 20 ? (
          <>
            <tspan x="100" dy="0">
              {short.slice(0, 18)}
            </tspan>
            <tspan x="100" dy="20">
              {short.slice(18)}
            </tspan>
          </>
        ) : (
          short
        )}
      </text>
      <rect x="70" y="260" width="60" height="8" rx="4" fill="white" opacity="0.15" />
    </svg>
  )
}
