import { Link } from "@tanstack/react-router";
import { type Article, formatDate } from "@/lib/articles";
import { artFor } from "@/lib/artwork";
import { entryImage } from "@/lib/stores";
import { FittedArt } from "@/components/GameArt";

export function ArticleCard({ article, large = false }: { article: Article; large?: boolean }) {
  const cover = article.entries.map(entryImage).find((src) => src !== null) ?? null;
  return (
    <Link to="/articles/$slug" params={{ slug: article.slug }} className="group block min-w-0">
      <div className="overflow-hidden rounded-sm neon-frame">
        {cover ? (
          <FittedArt src={cover} fallback={artFor(article.category)} width={920} height={430} className="aspect-[460/215] w-full" />
        ) : (
          <img src={artFor(article.category)} alt="" loading="lazy" width={920} height={430} className="aspect-[460/215] w-full object-cover" />
        )}
      </div>
      <p className="mt-4 flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-widest">
        <span className="rounded-sm bg-primary px-2 py-1 text-primary-foreground">{article.category}</span>
        <span className="text-muted-foreground">{article.entries.length} games ↗</span>
      </p>
      <h3 className={`mt-3 font-display uppercase leading-tight group-hover:text-link ${large ? "text-2xl sm:text-3xl md:text-4xl" : "text-2xl"}`}>{article.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{article.dek}</p>
      <p className="mt-3 text-xs text-muted-foreground">{article.byline} · {formatDate(article.published_at)}</p>
    </Link>
  );
}
