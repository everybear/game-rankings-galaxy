import { Link } from "@tanstack/react-router";
import { Coffee, Puzzle, Users } from "lucide-react";
import type { Article } from "@/lib/articles";
import { topics, topicLists } from "@/lib/topics";

const icons = { "cozy-games": Coffee, "puzzle-games": Puzzle, "co-op-games": Users };

export function TopicLinks({ articles }: { articles: readonly Article[] }) {
  return <div className="grid gap-4 sm:grid-cols-3">
    {topics.map((topic) => {
      const Icon = icons[topic.slug];
      return <Link key={topic.slug} to="/topics/$slug" params={{ slug: topic.slug }} className="group flex min-w-0 flex-col rounded-sm neon-frame bg-card p-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
        <div className="flex items-center justify-between gap-3"><Icon size={24} aria-hidden="true" className="text-secondary" /><span className="text-xs text-muted-foreground">{topicLists(topic, articles).length} lists</span></div>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{topic.kicker}</p>
        <h3 className="mt-2 font-display text-3xl uppercase text-link group-visited:text-link-visited">{topic.title} <span aria-hidden="true">↗</span></h3>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{topic.description.split(". ")[0]}.</p>
      </Link>;
    })}
  </div>;
}