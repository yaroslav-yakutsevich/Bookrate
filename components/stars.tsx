import { cn } from "@/lib/utils";

const STAR_PATH = "M12 2.6l2.9 6.2 6.7.8-4.9 4.7 1.2 6.7L12 17.7l-5.9 3.3 1.2-6.7L2.4 9.6l6.7-.8z";

function StarRow({ size, className }: { size: number; className: string }) {
  return (
    <span className="flex whitespace-nowrap" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" className={cn("shrink-0", className)}>
          <path d={STAR_PATH} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}

/** Read-only star rating; supports halves. */
export function Stars({ value, size = 16, className }: { value: number | null; size?: number; className?: string }) {
  const safe = Math.max(0, Math.min(5, value ?? 0));
  return (
    <span
      className={cn("relative inline-flex", className)}
      role="img"
      aria-label={value === null ? "Оценок пока нет" : `Оценка ${safe} из 5`}
    >
      <StarRow size={size} className="text-line" />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(safe / 5) * 100}%` }}>
        <StarRow size={size} className="text-gilt" />
      </span>
    </span>
  );
}
