export const FolioLogo = ({ className }: { className?: string }): JSX.Element => {
  return (
    <svg
      viewBox="0 0 120 72"
      className={className}
      role="img"
      aria-label="Folio logo"
      fill="none"
    >
      <path
        d="M60 60c-8-6-18-9-30-9V18c12 0 22 3 30 9m0 33c8-6 18-9 30-9V18c-12 0-22 3-30 9"
        stroke="#1D4ED8"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M60 27v33" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
      <path
        d="M19 18h12m58 0h12"
        stroke="#0F172A"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".45"
      />
    </svg>
  )
}
