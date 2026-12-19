import { Link } from "@tanstack/react-router";
import { Coffee, Puzzle, Users } from "lucide-react";
import type { Article } from "@/lib/articles";
import { topics, topicLists } from "@/lib/topics";

const icons = { "cozy-games": Coffee, "puzzle-games": Puzzle, "co-op-games": Users };

export function TopicLinks({ articles }: { articles: readonly Article[] }) {
  return <div className="grid gap-2 sm:grid-cols-3 sm:gap-4">
    {topics.map((topic) => {
      const Icon = icons[topic.slug];
      return <Link key={topic.slug} to="/topics/$slug" params={{ slug: topic.slug }} className="group grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-sm neon-frame bg-card px-3 py-3 sm:flex sm:flex-col sm:items-stretch sm:gap-0 sm:p-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
        <div className="contents sm:flex sm:items-center sm:justify-between sm:gap-3"><Icon size={24} aria-hidden="true" className="row-span-2 h-5 w-5 shrink-0 text-secondary sm:h-6 sm:w-6" /><span className="col-start-2 row-start-2 text-xs text-muted-foreground">{topicLists(topic, articles).length} lists</span></div>
        <p className="hidden sm:mt-5 sm:block sm:text-[10px] sm:font-bold sm:uppercase sm:tracking-widest sm:text-muted-foreground">{topic.kicker}</p>
        <h3 className="col-start-2 row-start-1 min-w-0 font-display text-xl uppercase text-link group-visited:text-link-visited sm:mt-2 sm:text-3xl">{topic.title} <span aria-hidden="true">↗</span></h3>
        <p className="hidden sm:mt-3 sm:block sm:text-sm sm:leading-relaxed sm:text-muted-foreground">{topic.description.split(". ")[0]}.</p>
      </Link>;
    })}
  </div>;
}