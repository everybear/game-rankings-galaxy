import { useEffect, useRef } from "react";

/** A game's image from Steam; if Steam has none, falls back to an original gameode illustration. */
export function GameArt({ src, fallback, className, priority = false, width, height }: { src: string; fallback: string; className?: string; priority?: boolean; width: number; height: number }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0 && img.src !== new URL(fallback, location.href).href) img.src = fallback;
  }, [fallback]);
  return (
    <img
      ref={ref}
      src={src}
      alt=""
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      {...(priority ? { fetchPriority: "high" as const } : {})}
      onError={(e) => {
        if (!e.currentTarget.src.endsWith(fallback)) e.currentTarget.src = fallback;
      }}
      className={className}
    />
  );
}
