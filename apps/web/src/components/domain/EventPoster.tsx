import { useState } from "react";
import { cn } from "@/lib/utils";

export function EventPoster({
  src,
  alt,
  aspect = "card",
  eager = false,
  className,
}: {
  src: string;
  alt: string;
  aspect?: "card" | "hero" | "thumb";
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const aspectClass =
    aspect === "hero"
      ? "aspect-[16/9] sm:aspect-[21/9]"
      : aspect === "thumb"
        ? "aspect-square h-20 w-20"
        : "aspect-[16/10]";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-[#191F2B]",
        aspectClass,
        className,
      )}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#121722] via-[#191F2B] to-[#08090D] p-4 text-center">
          <span className="font-display text-xs uppercase tracking-[0.2em] text-[#697181]">
            NOCTURNE
          </span>
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090D]/80 via-transparent to-black/15"
      />
    </div>
  );
}
