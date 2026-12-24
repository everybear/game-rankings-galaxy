import { Link } from "@tanstack/react-router";
import { Coffee, Puzzle, Users, BookOpen, Ghost, Blocks, Swords, Snowflake } from "lucide-react";
import type { Article } from "@/lib/articles";
import { topics, topicLists } from "@/lib/topics";

const icons = { "winter-games": Snowflake, "cozy-games": Coffee, "puzzle-games": Puzzle, "co-op-games": Users, "rpg-story-games": BookOpen, "horror-survival-games": Ghost, "strategy-building-games": Blocks, "action-roguelike-games": Swords };

export function TopicLinks({ articles, expanded = false }: { articles: readonly Article[]; expanded?: boolean }) {
  // Compact one-line tiles: icon, name and list count. No kicker or description (owner, 24 December 2026).
  return <div className={`grid gap-2 sm:gap-3 ${expanded ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
    {(expanded ? topics : topics.slice(0, 3)).map((topic) => {
      const Icon = icons[topic.slug];
      return <Link key={topic.slug} to="/topics/$slug" params={{ slug: topic.slug }} className="group grid min-h-11 min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-sm neon-frame bg-card px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
        <Icon size={20} aria-hidden="true" className="size-5 shrink-0 text-secondary" />
        <h3 className="min-w-0 truncate font-display text-lg uppercase text-link group-visited:text-link-visited">{topic.title}</h3>
        <span className="shrink-0 text-xs text-muted-foreground">{topicLists(topic, articles).length} lists</span>
      </Link>;
    })}
  </div>;
}
