export function BuddyMascot({
  className,
  title = "橙豆",
}: {
  className?: string
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      role="img"
      aria-label={title}
    >
      <circle cx="40" cy="42" r="34" fill="#12305c" stroke="#071428" strokeWidth="4" />
      <path
        d="M34 16c2-8 10-10 14-4 2 3-1 6-4 5"
        fill="#1b1a22"
        stroke="#071428"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="34" r="18" fill="#ffd7b0" stroke="#071428" strokeWidth="3.5" />
      <path
        d="M23 32c4-8 30-8 34 0"
        fill="#ffe14a"
        stroke="#071428"
        strokeWidth="3"
      />
      <circle cx="34" cy="35" r="2.4" fill="#071428" />
      <circle cx="46" cy="35" r="2.4" fill="#071428" />
      <circle cx="34.8" cy="34.2" r="0.8" fill="#fff" />
      <circle cx="46.8" cy="34.2" r="0.8" fill="#fff" />
      <path
        d="M34 41c3 4 9 4 12 0"
        fill="none"
        stroke="#071428"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M24 54c4-8 28-8 32 0v10H24z"
        fill="#ff7a1a"
        stroke="#071428"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <text
        x="40"
        y="64"
        textAnchor="middle"
        fontSize="11"
        fontWeight="900"
        fill="#fff7ea"
      >
        搭
      </text>
    </svg>
  )
}
