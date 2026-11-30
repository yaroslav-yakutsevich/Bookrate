import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-gilt text-gilt-ink hover:bg-gilt-strong",
  secondary: "border border-line bg-raised text-ink hover:border-muted",
  ghost: "text-muted hover:bg-raised hover:text-ink",
  danger: "border border-danger/40 text-danger hover:bg-danger/10",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
};

/** Class names shared by <button> and <Link> so both look identical. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string): string {
  return cn(base, variants[variant], sizes[size], extra);
}

export const inputClass =
  "w-full rounded-md border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-gilt focus:outline-none";
