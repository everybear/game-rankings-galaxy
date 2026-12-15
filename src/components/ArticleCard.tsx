import { Link } from "@tanstack/react-router";
import { type Article, formatDate } from "@/lib/articles";

export function ArticleCard({ article }: { article: Article }) {
  return (
    <Link to="/articles/$slug" params={{ slug: article.slug }} className="group block">
      <div className="flex aspect-[2/1] items-end justify-between overflow-hidden rounded-sm border border-border bg-linear-to-br from-card to-muted p-6 group-hover:border-primary">
        <span className="font-display text-4xl uppercase text-primary">{article.category}</span>
        <span className="text-xs uppercase tracking-widest text-muted-foreground">The picks ↗</span>
      </div>
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-secondary">{article.category}</p>
      <h3 className="mt-1 font-display text-2xl uppercase leading-tight group-hover:text-primary">{article.title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{article.dek}</p>
      <p className="mt-3 text-xs text-muted-foreground">{article.byline} · {formatDate(article.published_at)}</p>
    </Link>
  );
}
