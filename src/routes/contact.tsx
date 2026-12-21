import { useState } from "react";
import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { contactSchema } from "@/lib/contact";
import { sendContactMessage } from "@/lib/contact.functions";

const title = "Contact — gameode";
const description = "Send the gameode team a question, correction or idea. Your message goes privately to our dashboard.";
export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () => ({ meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Contact,
});
const blank = { username: "", replyEmail: "", subject: "", message: "", website: "" };
const field = "mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-base outline-hidden focus:border-primary";

function Contact() {
  const hydrated = useHydrated();
  const send = useServerFn(sendContactMessage);
  const [form, setForm] = useState(blank);
  const set = (patch: Partial<typeof blank>) => setForm((prev) => ({ ...prev, ...patch }));
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = contactSchema.safeParse({ ...form, replyEmail: form.replyEmail.trim() });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your message and try again.");
      const result = await send({ data: parsed.data });
      if (!result.ok) throw new Error("Your message wasn't sent. Please try again. Your text is still here.");
    },
    onSuccess: () => setForm(blank),
  });
  return <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
    <p className="text-xs font-bold uppercase tracking-widest text-primary">Talk to the gamers behind the lists</p>
    <h1 className="mt-3 font-display text-4xl uppercase sm:text-5xl">Contact gameode</h1>
    <p className="mt-4 leading-relaxed text-muted-foreground">Have a question, spotted a mistake, or want to share an idea? Your message goes privately to the people who run gameode. No account needed.</p>
    {mutation.isSuccess ? <div role="status" className="mt-8 rounded-sm border border-primary bg-card p-6">
      <h2 className="font-display text-2xl uppercase">Message received</h2>
      <p className="mt-3 text-sm text-muted-foreground">Your message is in our dashboard. No email notification or confirmation is sent.</p>
      <button type="button" onClick={() => mutation.reset()} className="mt-5 min-h-11 font-bold text-link underline">Send another message</button>
    </div> : <form data-testid="contact-form" className="mt-8 space-y-5 rounded-sm border border-border bg-card/60 p-5 sm:p-8" onSubmit={(e) => { e.preventDefault(); if (!mutation.isPending) mutation.mutate(); }}>
      <label className="block text-sm font-bold">Gamer username (optional)<input className={field} maxLength={80} autoComplete="nickname" value={form.username} onChange={(e) => set({ username: e.target.value })} /><span className="mt-1 block text-xs font-normal text-muted-foreground">No real name needed.</span></label>
      <label className="block text-sm font-bold">Reply email (required)<input className={field} required type="email" maxLength={254} autoComplete="email" value={form.replyEmail} onChange={(e) => set({ replyEmail: e.target.value })} /><span className="mt-1 block text-xs font-normal text-muted-foreground">We need your email so the team can reply. It won't be published or receive automatic emails.</span></label>
      <label className="block text-sm font-bold">Subject<input className={field} required minLength={3} maxLength={150} value={form.subject} onChange={(e) => set({ subject: e.target.value })} /></label>
      <label className="block text-sm font-bold">Message<textarea className={field} required minLength={10} maxLength={3000} rows={6} value={form.message} onChange={(e) => set({ message: e.target.value })} /><span className="mt-1 block text-xs font-normal text-muted-foreground">{form.message.length} / 3000 · Please don't include sensitive personal information.</span></label>
      <div className="hidden" aria-hidden="true"><label>Leave this empty<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set({ website: e.target.value })} /></label></div>
      <p className="text-xs leading-relaxed text-muted-foreground">Messages are saved privately for the team to read and handle, with no automatic emails. See our <Link to="/privacy" className="text-link underline">privacy policy</Link>.</p>
      {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
      <button disabled={!hydrated || mutation.isPending} className="min-h-11 rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">{mutation.isPending ? "Sending…" : "Send message"}</button>
    </form>}
    <p className="mt-6 text-sm text-muted-foreground">Want a game added to a particular list? Use that list's Suggest a game button. For questions about your personal data, use the <Link to="/privacy" className="text-link underline">privacy request form</Link>.</p>
  </div>;
}