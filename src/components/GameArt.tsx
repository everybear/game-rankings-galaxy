import { useEffect, useRef, useState } from "react";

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

/**
 * Shows the whole image, never a crop: where its shape differs from the box, a soft blurred copy of the same image fills the rest.
 * `zoom` enlarges the picture around its center; it is set per game by the team, only where no text ends up cut.
 */
export function FittedArt({ src, fallback, className = "", priority = false, width, height, zoom }: { src: string; fallback: string; className?: string; priority?: boolean; width: number; height: number; zoom?: number | undefined }) {
  return (
    <div className={"relative overflow-hidden bg-card " + className}>
      <GameArt src={src} fallback={fallback} width={width} height={height} className="absolute inset-0 size-full scale-125 object-cover opacity-70 blur-xl" />
      <div className="absolute inset-0" data-zoom={zoom && zoom > 1 ? zoom : undefined} style={zoom && zoom > 1 ? { transform: `scale(${zoom})` } : undefined}>
        <GameArt src={src} fallback={fallback} priority={priority} width={width} height={height} className="absolute inset-0 size-full object-contain" />
      </div>
    </div>
  );
}

/**
 * A browse card's picture: the tall cover when the store has one; when that fails to load, the game's
 * wide picture shown whole; only when both are missing, the gameode illustration.
 */
export function CoverArt({ tall, wide, fallback, priority = false, zoom, frame = "rounded-sm neon-frame transition group-hover:-translate-y-1" }: { tall: string | null; wide: string | null; fallback: string; priority?: boolean; /** Zoom for the wide picture, when the game has no tall cover of its own. */ zoom?: number | undefined; /** The frame around the picture; the site's neon frame unless the surrounding card has a look of its own. */ frame?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A picture that failed before the page became interactive never reports its error.
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(tall);
  }, [tall]);
  if (tall && failed !== tall) {
    return (
      <div className={"relative aspect-[2/3] overflow-hidden " + frame}>
        <img ref={ref} src={tall} alt="" width={600} height={900} loading={priority ? "eager" : "lazy"} {...(priority ? { fetchPriority: "high" as const } : {})}
          onError={() => setFailed(tall)} className="absolute inset-0 size-full object-cover" />
      </div>
    );
  }
  return (
    <div className={"overflow-hidden " + frame}>
      <FittedArt src={wide ?? fallback} fallback={fallback} priority={priority} width={600} height={900} className="aspect-[2/3] w-full" zoom={!tall && wide ? zoom : undefined} />
    </div>
  );
}
