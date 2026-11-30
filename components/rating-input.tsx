"use client";

import { useState } from "react";
import { Stars } from "@/components/stars";
import { cn } from "@/lib/utils";

// 1 .. 5 in steps of 0.5; the first star is a single full-width target because 0.5 is not a valid rating.
const VALUES = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

interface RatingInputProps {
  value: number | null;
  onChange: (value: number) => void;
  disabled?: boolean;
  size?: number;
}

export function RatingInput({ value, onChange, disabled, size = 32 }: RatingInputProps) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  return (
    <div className="inline-flex items-center gap-3">
      <div className="relative inline-flex" onMouseLeave={() => setHover(null)}>
        <Stars value={shown} size={size} />
        <div role="radiogroup" aria-label="Ваша оценка" className="absolute inset-0 flex">
          {VALUES.map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={value === v}
              aria-label={`${v} из 5`}
              disabled={disabled}
              onMouseEnter={() => setHover(v)}
              onFocus={() => setHover(v)}
              onBlur={() => setHover(null)}
              onClick={() => onChange(v)}
              className={cn("h-full cursor-pointer disabled:cursor-not-allowed", v === 1 ? "basis-[20%]" : "basis-[10%]")}
            />
          ))}
        </div>
      </div>
      <span className="min-w-8 text-sm tabular-nums text-muted" aria-live="polite">
        {shown ? shown.toString().replace(".", ",") : ""}
      </span>
    </div>
  );
}
