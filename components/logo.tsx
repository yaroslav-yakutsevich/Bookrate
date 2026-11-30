import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-gilt" aria-label="BookRate, на главную">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden>
        <path
          d="M4 8.5c4-2.2 8-2 12 1 4-3 8-3.2 12-1V25c-4-2.2-8-2-12 1-4-3-8-3.2-12-1z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M16 9.5V26" stroke="currentColor" strokeWidth="2" />
        <path d="M22 12.2l.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" fill="currentColor" />
      </svg>
      <span className="font-serif text-xl font-semibold tracking-tight text-ink">BookRate</span>
    </Link>
  );
}
