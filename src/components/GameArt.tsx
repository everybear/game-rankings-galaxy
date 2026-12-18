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

/** Shows the whole image, never a crop: where its shape differs from the box, a soft blurred copy of the same image fills the rest. */
export function FittedArt({ src, fallback, className = "", priority = false, width, height }: { src: string; fallback: string; className?: string; priority?: boolean; width: number; height: number }) {
  return (
    <div className={"relative overflow-hidden bg-card " + className}>
      <GameArt src={src} fallback={fallback} width={width} height={height} className="absolute inset-0 size-full scale-125 object-cover opacity-70 blur-xl" />
      <GameArt src={src} fallback={fallback} priority={priority} width={width} height={height} className="absolute inset-0 size-full object-contain" />
    </div>
  );
}
