import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { sendPrivacyRequest } from "@/lib/privacy.functions";
import { privacyKindLabel, privacyKinds, privacyLimitNote, privacyRequestMessage, privacyRequestSchema, type PrivacyKind } from "@/lib/privacy-rules";

const field = "mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-sm outline-hidden focus:border-link";
const blank: { kind: PrivacyKind; message: string; replyTo: string; attach: boolean; website: string } = { kind: "delete", message: "", replyTo: "", attach: true, website: "" };

export function PrivacyRequestForm() {
  const send = useServerFn(sendPrivacyRequest);
  const [form, setForm] = useState(blank);
  const [sent, setSent] = useState(false);
  const set = (patch: Partial<typeof blank>) => setForm((f) => ({ ...f, ...patch }));

  const mutation = useMutation({
    mutationFn: async () => {
      // Only read, never created here: a browser that never rated or suggested has nothing to attach.
      const device = form.attach ? localStorage.getItem("gameode-voter") : null;
      const parsed = privacyRequestSchema.safeParse({ kind: form.kind, message: form.message, replyTo: form.replyTo, device, website: form.website });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      const result = await send({ data: parsed.data });
      if (!result.ok) throw new Error(privacyRequestMessage(result.reason));
    },
    onSuccess: () => {
      setSent(true);
      setForm(blank);
    },
  });

  if (sent) {
    return (
      <div role="status" className="rounded-sm border border-primary p-4">
        <p className="font-bold text-foreground">Thanks. Your request has reached the people who run gameode.</p>
        <p className="mt-1 text-muted-foreground">We answer within one month. If you left a way to reply, we'll use it only for this request.</p>
        <button type="button" onClick={() => { setSent(false); mutation.reset(); }} className="mt-4 font-bold text-link underline underline-offset-4">Send another request</button>
      </div>
    );
  }

  return (
    <form
      data-testid="privacy-request-form"
      className="space-y-4 rounded-sm border border-border bg-card/60 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
    >
      <label className="block font-semibold text-foreground">
        What do you need?
        <select className={field} value={form.kind} onChange={(e) => set({ kind: privacyKinds.find((k) => k === e.target.value) ?? "question" })}>
          {privacyKinds.map((k) => <option key={k} value={k}>{privacyKindLabel[k]}</option>)}
        </select>
      </label>
      <label className="block font-semibold text-foreground">
        Your request
        <textarea className={field} required rows={5} minLength={10} maxLength={1500} value={form.message} onChange={(e) => set({ message: e.target.value })} placeholder="For example: please delete the ratings I gave from this browser." />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">{form.message.trim().length} / 1500</span>
      </label>
      <label className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 font-normal text-foreground">
        <input type="checkbox" className="mt-1 size-4" checked={form.attach} onChange={(e) => set({ attach: e.target.checked })} />
        <span>
          Attach this browser's rating number
          <span className="mt-1 block text-xs text-muted-foreground">It lets us find the ratings and suggestions made from this browser. Without it we usually can't tell which ones are yours. Send the request from the browser you rated with.</span>
        </span>
      </label>
      <label className="block font-semibold text-foreground">
        How can we reply? <span className="font-normal text-muted-foreground">(optional)</span>
        <input className={field} maxLength={200} value={form.replyTo} onChange={(e) => set({ replyTo: e.target.value })} placeholder="An email address or other contact" autoComplete="off" />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">Leave it empty if you don't need an answer, for example when asking us to delete your ratings. For a copy of your data we need somewhere to send it.</span>
      </label>
      <div aria-hidden="true" className="hidden">
        <label>
          Leave this empty
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set({ website: e.target.value })} />
        </label>
      </div>
      <p className="text-sm text-muted-foreground">{privacyLimitNote}</p>
      {mutation.error && <p role="alert" className="text-destructive">{mutation.error.message}</p>}
      <button type="submit" disabled={mutation.isPending} className="inline-flex items-center justify-center rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">
        {mutation.isPending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
