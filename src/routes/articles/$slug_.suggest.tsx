import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { canonicalArticleSlug } from "@/lib/article-urls";
import { useSuspenseQuery } from "@tanstack/react-query";
import { articleBySlugQuery } from "@/lib/articles";
import { SuggestGame } from "@/components/SuggestGame";

export const Route = createFileRoute("/articles/$slug_/suggest")({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => {
    const slug = canonicalArticleSlug(params.slug);
    if (slug !== params.slug) throw redirect({ to: "/articles/$slug/suggest", params: { slug }, search: true, hash: location.hash, statusCode: 301 });
  },
  loader: async ({ params, context }) => {
    const article = await context.queryClient.ensureQueryData(articleBySlugQuery(params.slug));
    if (!article || !article.published) throw notFound();
    return { title: article.title };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `Suggest a game for ${loaderData.title} — gameode` : "Suggest a game — gameode";
    const description = loaderData
      ? `Tell the gameode editors which game is missing from ${loaderData.title}. Free reader account needed.`
      : "Suggest a game for a gameode best-of list.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: SuggestPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-4xl uppercase">List not found</h1>
      <Link to="/editorial" className="mt-6 inline-block text-link underline visited:text-link-visited">Back to all lists</Link>
    </div>
  ),
  errorComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-4xl uppercase">Something went wrong</h1>
      <Link to="/editorial" className="mt-6 inline-block text-link underline visited:text-link-visited">Back to all lists</Link>
    </div>
  ),
});

const steps = [
  { title: "You suggest", text: "Find the game by name. There is nothing else to fill in." },
  { title: "An editor checks", text: "A real person on our team reads every suggestion." },
  { title: "Readers rank it", text: "Approved games join the list, and reader ratings decide how high they climb." },
];

function SuggestPage() {
  const { slug } = Route.useParams();
  const { data: article } = useSuspenseQuery(articleBySlugQuery(slug));
  if (!article) return null;
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 md:py-16">
      <Link to="/articles/$slug" params={{ slug }} className="text-sm font-bold text-link underline visited:text-link-visited">Back to {article.title}</Link>
      <p className="mt-8 text-xs font-bold uppercase tracking-widest text-secondary">Suggest a game</p>
      <h1 className="mt-3 break-words font-display text-4xl uppercase leading-tight sm:text-5xl">What's missing from {article.title}?</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">Know a game that belongs on this list? Send it to our editors with your free gameode account.</p>

      <ol className="mt-8 grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="rounded-sm border border-border bg-card/40 p-4">
            <span className="font-display text-2xl text-primary neon-text">{String(index + 1).padStart(2, "0")}</span>
            <p className="mt-2 text-sm font-bold">{step.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.text}</p>
          </li>
        ))}
      </ol>

      <section aria-labelledby="already-heading" className="mt-8">
        <h2 id="already-heading" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Already on this list</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {article.entries.map((game) => (
            <li key={game.title} className="rounded-sm border border-border px-3 py-1 text-xs text-foreground/90">{game.title}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="form-heading" className="mt-10">
        <h2 id="form-heading" className="mb-4 font-display text-2xl uppercase">Your suggestion</h2>
        <SuggestGame articleId={article.id} slug={slug} listed={article.entries.map((game) => game.title)} />
      </section>
    </div>
  );
}
