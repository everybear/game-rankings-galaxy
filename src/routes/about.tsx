import { createFileRoute, Link } from "@tanstack/react-router";
import { meta } from "@/lib/community";
import { PageHeading } from "@/components/Community";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => meta("About us", "gameode is a small team of gamers making best-of game lists for every mood, ranked by the gamers who read them."),
  component: About,
});

const card = "neon-frame rounded-sm border border-border bg-card p-6";
const heading = "font-display text-2xl uppercase";
const text = "mt-3 text-sm leading-relaxed text-muted-foreground";
const link = "font-bold text-link underline underline-offset-4";

const promises = [
  { title: "Picked by people who play", body: "Every list is put together by our own team of gamers. We write under gamer usernames, the same way you would." },
  { title: "Ranked by you", body: "Rate the games on a list and the order changes. The ranking you see is the readers' ranking, not only ours." },
  { title: "Straight from the stores", body: "Game pictures and links come from each game's official store page. Where a store link earns us a commission, the list says so." },
  { title: "Nothing made up", body: "If we say a game has co-op, crossplay or a console version, we checked it first. Spot a mistake? Tell us and we will fix it." },
];

function About() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <PageHeading eyebrow="Who is behind the lists" title="About gameode" description="Lists of games. Ranked by gamers. We help you find something to play for whatever mood you are in." />

      <section aria-labelledby="about-what">
        <h2 id="about-what" className={heading}>What gameode is</h2>
        <p className={text}>
          gameode is a home for best-of game lists. Some answer the questions gamers actually search for, like the best farming games or games like the one you just finished. Others are for oddly specific moods, like the week between Christmas and New Year when nobody knows what day it is.
        </p>
        <p className={text}>
          Around the lists there is a game directory where every listed game has its own page, linking back to each list it appears on. With a free account you can rate picks, save favorites, build your own lists, add friends and suggest games we missed.
        </p>
      </section>

      <section aria-labelledby="about-how" className="mt-12">
        <h2 id="about-how" className={heading}>How we work</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {promises.map((item) => (
            <article key={item.title} className={card}>
              <h3 className="font-bold text-primary">{item.title}</h3>
              <p className={text}>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="about-team" className="mt-12">
        <h2 id="about-team" className={heading}>Who we are</h2>
        <p className={text}>
          We are a small independent team of gamers based in Latvia. gameode is not owned by, or affiliated with, any game store or publisher, and nobody pays to appear on a list.
        </p>
      </section>

      <section aria-labelledby="about-join" className="mt-12 rounded-sm border border-primary/40 bg-card p-6 sm:p-8">
        <h2 id="about-join" className={heading}>Come play along</h2>
        <p className={text}>Start with a list, rate what you have played, and tell us what belongs on it.</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to="/editorial" className="inline-flex min-h-11 items-center rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Browse the lists</Link>
          <Link to="/games" className={`inline-flex min-h-11 items-center ${link}`}>Explore games</Link>
          <Link to="/contact" className={`inline-flex min-h-11 items-center ${link}`}>Contact us</Link>
        </div>
      </section>
    </div>
  );
}
