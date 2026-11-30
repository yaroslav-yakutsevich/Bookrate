"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface BookCoverProps {
  title: string;
  author: string;
  coverUrl: string | null;
  className?: string;
}

const HUES = [268, 292, 322, 348, 14, 38, 172, 204];

function hueFor(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return HUES[hash % HUES.length];
}

/**
 * Always renders a typographic cover first (so layout never jumps and books without images still look
 * intentional), then fades the real image in on top once it has loaded successfully.
 */
export function BookCover({ title, author, coverUrl, className }: BookCoverProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const hue = hueFor(`${title}|${author}`);

  return (
    <div
      role="img"
      aria-label={`Обложка книги «${title}»`}
      className={cn("relative aspect-[2/3] w-full overflow-hidden rounded-[4px] bg-raised shadow-lg shadow-black/40", className)}
      style={{ containerType: "inline-size" }}
    >
      <div
        aria-hidden
        className="absolute inset-0 flex flex-col justify-between p-[9cqw] text-center"
        style={{ background: `linear-gradient(160deg, hsl(${hue} 34% 30%), hsl(${hue} 40% 15%))` }}
      >
        <div className="pointer-events-none absolute inset-[5cqw] rounded-[2px] border border-gilt/50" />
        <div className="relative flex flex-1 items-center justify-center px-[3cqw]">
          <span
            className="line-clamp-5 font-serif font-semibold leading-tight text-[#f6e9c8]"
            style={{ fontSize: "11cqw", textWrap: "balance" }}
          >
            {title}
          </span>
        </div>
        <span className="relative line-clamp-2 text-[#d8c7a0]" style={{ fontSize: "7cqw" }}>
          {author}
        </span>
      </div>

      {coverUrl && !failed && (
        // eslint-disable-next-line @next/next/no-img-element -- external covers from many hosts; a failed load falls back to the typographic cover
        <img
          src={coverUrl}
          alt=""
          loading="lazy"
          onLoad={(event) => {
            // Some catalogs answer with a 1x1 placeholder for unknown covers.
            if (event.currentTarget.naturalWidth < 20) setFailed(true);
            else setLoaded(true);
          }}
          onError={() => setFailed(true)}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-300", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </div>
  );
}
