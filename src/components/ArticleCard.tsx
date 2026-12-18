import { Link } from "@tanstack/react-router";
import { type Article, formatDate } from "@/lib/articles";
import { artFor } from "@/lib/artwork";
import { entryImage } from "@/lib/stores";
import { GameArt } from "@/components/GameArt";

export function ArticleCard({ article, large = false }: { article: Article; large?: boolean }) {
  const cover = article.entries.map(entryImage).find((src) => src !== null) ?? null;
  return (
    <Link to="/articles/$slug" params={{ slug: article.slug }} className="group block min-w-0">
      <div className={`relative overflow-hidden rounded-sm neon-frame ${large ? "aspect-[16/9]" : "aspect-[2/1]"}`}>
        <GameArt
          src={cover ?? artFor(article.category)}
          fallback={artFor(article.category)}
          width={920}
          height={430}
          className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-transparent" />
        <span className="absolute left-4 top-4 rounded-sm bg-primary px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-primary-foreground">{article.category}</span>
        <span className="absolute bottom-4 right-4 text-xs uppercase tracking-widest text-foreground">{article.entries.length} games ↗</span>
      </div>
      <h3 className={`mt-4 font-display uppercase leading-tight group-hover:text-link ${large ? "text-2xl sm:text-3xl md:text-4xl" : "text-2xl"}`}>{article.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{article.dek}</p>
      <p className="mt-3 text-xs text-muted-foreground">{article.byline} · {formatDate(article.published_at)}</p>
    </Link>
  );
}
