import type { BuddyGender } from "./buddy-draw"
import { BUDDY_NAMES } from "./buddy-draw"

export function BuddyMascot({
  className,
  gender = "male",
  title,
}: {
  className?: string
  gender?: BuddyGender
  title?: string
}) {
  const label = title ?? BUDDY_NAMES[gender]
  if (gender === "female") {
    return (
      <svg viewBox="0 0 80 80" className={className} role="img" aria-label={label}>
        <circle cx="40" cy="42" r="34" fill="#12305c" stroke="#071428" strokeWidth="4" />
        <ellipse cx="20" cy="40" rx="10" ry="17" fill="#7a4334" />
        <ellipse cx="60" cy="40" rx="10" ry="17" fill="#7a4334" />
        <ellipse cx="23" cy="24" rx="6.5" ry="4.2" fill="#ffe14a" />
        <ellipse cx="57" cy="24" rx="6.5" ry="4.2" fill="#ffe14a" />
        <path d="M26 56c2 10 7 14 9 14h10c2 0 7-4 9-14" fill="#ffe6d4" />
        <path d="M22 48c4-12 32-12 36 0v14c-7 7-29 7-36 0z" fill="#ff86b4" />
        <path d="M24 60h32l3 8H21z" fill="#7dffd8" />
        <circle cx="40" cy="34" r="18" fill="#ffe6d4" />
        <path d="M23 32c5-17 29-17 34 0-8-7-26-7-34 0z" fill="#7a4334" />
        <ellipse cx="32.5" cy="36" rx="4.8" ry="5.6" fill="#fff" />
        <ellipse cx="47.5" cy="36" rx="4.8" ry="5.6" fill="#fff" />
        <ellipse cx="33.2" cy="37.2" rx="2.5" ry="3" fill="#071428" />
        <ellipse cx="48.2" cy="37.2" rx="2.5" ry="3" fill="#071428" />
        <circle cx="34.4" cy="35.6" r="1.1" fill="#fff" />
        <circle cx="49.4" cy="35.6" r="1.1" fill="#fff" />
        <ellipse cx="28" cy="43" rx="3.8" ry="2.2" fill="#ff9fba" />
        <ellipse cx="52" cy="43" rx="3.8" ry="2.2" fill="#ff9fba" />
        <path d="M34.5 45.5c3.4 3.8 7.6 3.8 11 0" fill="none" stroke="#071428" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 80 80" className={className} role="img" aria-label={label}>
      <circle cx="40" cy="42" r="34" fill="#12305c" stroke="#071428" strokeWidth="4" />
      <path d="M27 56c2 10 7 14 9 14h8c2 0 7-4 9-14" fill="#ffe0be" />
      <path d="M22 48c4-12 32-12 36 0v15c-7 7-29 7-36 0z" fill="#ff8f33" />
      <path d="M26 61h28v8H26z" fill="#2f6ad0" />
      <circle cx="40" cy="34" r="18" fill="#ffe0be" />
      <path d="M23 32c4-16 30-16 34 0-9-7-25-7-34 0z" fill="#4a2c1d" />
      <path d="M38 15c2-8 11-9 13-2 4-5 10-2 7 4-5-1-8 2-10 5" fill="#4a2c1d" />
      <ellipse cx="33" cy="36" rx="4.6" ry="5.4" fill="#fff" />
      <ellipse cx="47" cy="36" rx="4.6" ry="5.4" fill="#fff" />
      <ellipse cx="33.7" cy="37.2" rx="2.4" ry="2.9" fill="#071428" />
      <ellipse cx="47.7" cy="37.2" rx="2.4" ry="2.9" fill="#071428" />
      <circle cx="34.8" cy="35.6" r="1.1" fill="#fff" />
      <circle cx="48.8" cy="35.6" r="1.1" fill="#fff" />
      <ellipse cx="28.5" cy="43" rx="3.6" ry="2.1" fill="#ffb48f" />
      <ellipse cx="51.5" cy="43" rx="3.6" ry="2.1" fill="#ffb48f" />
      <path d="M34.5 45.5c3.4 3.8 7.6 3.8 11 0" fill="none" stroke="#071428" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}
