import { Link } from "@tanstack/react-router";
import { type Article, formatDate, fallbackImage } from "@/lib/articles";

export function ArticleCard({ article }: { article: Article }) {
  return (
    <Link to="/articles/$slug" params={{ slug: article.slug }} className="group block">
      <div className="aspect-video overflow-hidden rounded-sm border border-border">
        <img src={article.image_url || fallbackImage} alt="" loading="lazy" width={1280} height={720} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </div>
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-secondary">{article.category}</p>
      <h3 className="mt-1 font-display text-2xl uppercase leading-tight group-hover:text-primary">{article.title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{article.dek}</p>
      <p className="mt-3 text-xs text-muted-foreground">{article.byline} · {formatDate(article.published_at)}</p>
    </Link>
  );
}
