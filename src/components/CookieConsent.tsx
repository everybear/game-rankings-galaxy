import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Switch } from "@/components/ui/switch";
import {
  needsAnswer,
  onConsentChange,
  readChoice,
  saveChoices,
  type Choice,
  type Purpose,
} from "@/lib/consent";

const purposes: Purpose[] = ["analytics", "advertising"];
const openSettingsEvent = "gameode:open-cookie-settings";

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      className="text-left text-link underline visited:text-link-visited"
      onClick={() => window.dispatchEvent(new Event(openSettingsEvent))}
    >
      Cookie settings
    </button>
  );
}

function globalPrivacyControl(): boolean {
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function CookieConsent() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [choices, setChoices] = useState<Record<Purpose, boolean>>({ analytics: false, advertising: false });
  const [gpc, setGpc] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const onPrivacy = pathname === "/privacy";
  const modal = open && !onPrivacy;

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void needsAnswer(purposes).then((needed) => {
        if (active && needed) {
          setChoices({ analytics: readChoice("analytics") === "granted", advertising: readChoice("advertising") === "granted" });
          setOpen(true);
        } else if (active && !needed) {
          setOpen(false);
          setSettings(false);
        }
      });
    };
    refresh();
    const unsubscribe = onConsentChange(refresh);
    const openSettings = () => {
      setGpc(globalPrivacyControl());
      setChoices({ analytics: readChoice("analytics") === "granted", advertising: readChoice("advertising") === "granted" });
      setSettings(true);
      setOpen(true);
    };
    window.addEventListener(openSettingsEvent, openSettings);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener(openSettingsEvent, openSettings);
    };
  }, []);

  useEffect(() => {
    const page = document.getElementById("site-page");
    const panel = panelRef.current;
    if (!open || !panel) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const previousPadding = page?.style.paddingBottom ?? "";

    if (page) page.inert = modal;
    if (modal) document.body.style.overflow = "hidden";
    if (open && onPrivacy && page) page.style.paddingBottom = `${panel.offsetHeight}px`;

    const focusable = () => Array.from(
      panel.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex='-1'])"),
    ).filter((element) => element.offsetParent !== null);
    if (modal) focusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (!modal) return;
      if (event.key === "Escape") {
        event.preventDefault();
        return;
      }
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (page) {
        page.inert = false;
        page.style.paddingBottom = previousPadding;
      }
      document.body.style.overflow = previousOverflow;
      if (modal && previousFocus?.isConnected) previousFocus.focus();
    };
  }, [modal, onPrivacy, open, settings]);

  if (!open) return null;

  const save = (next: Record<Purpose, boolean>) => {
    const answers = Object.fromEntries(
      purposes.map((purpose) => [purpose, next[purpose] ? "granted" : "denied" satisfies Choice]),
    ) as Record<Purpose, Choice>;
    saveChoices(answers);
    setOpen(false);
    setSettings(false);
  };

  return (
    <>
      {modal && <div className="fixed inset-0 z-[70] bg-background/85" aria-hidden="true" />}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={modal ? true : undefined}
        aria-labelledby="cookie-heading"
        className={onPrivacy
          ? "fixed inset-x-0 bottom-0 z-[80] max-h-[85vh] overflow-y-auto border-t border-border bg-card px-5 py-5 shadow-2xl"
          : "fixed inset-x-4 top-1/2 z-[80] mx-auto max-w-lg -translate-y-1/2 rounded-md border border-border bg-card p-5 shadow-2xl sm:p-6"}
      >
        <div className={onPrivacy ? "mx-auto max-w-3xl" : undefined}>
          <p className="text-[10px] font-bold uppercase tracking-[.22em] text-secondary">Your privacy, your call</p>
          <h2 id="cookie-heading" className="mt-2 font-display text-2xl uppercase">
            {settings ? "Cookie settings" : "A quick choice before you read"}
          </h2>

          {!settings ? (
            <>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                We count visits without identifying you. If you accept, we also measure clicks and other actions, and analytics cookies tell us how the site is used. Advertising uses cookies to show and measure ads, and to personalize them if you agree. This helps us improve the site and measure our advertising.{" "}
                <Link to="/privacy" className="text-link underline visited:text-link-visited">Read our privacy policy</Link>.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => save({ analytics: false, advertising: false })} className="min-h-11 rounded-sm bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Reject all</button>
                <button type="button" onClick={() => save({ analytics: true, advertising: true })} className="min-h-11 rounded-sm bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Accept all</button>
              </div>
              <button type="button" onClick={() => { setGpc(globalPrivacyControl()); setSettings(true); }} className="mt-4 min-h-11 w-full text-sm font-semibold text-muted-foreground underline underline-offset-4">Cookie settings</button>
            </>
          ) : (
            <>
              {gpc && <p className="mt-3 rounded-sm border border-border bg-background/50 p-3 text-sm text-muted-foreground">Your browser's Global Privacy Control signal applies, so optional cookies are off.</p>}
              <div className="mt-4 divide-y divide-border border-y border-border">
                <div className="flex items-center justify-between gap-4 py-4">
                  <div><p className="text-sm font-bold">Necessary</p><p className="mt-1 text-xs text-muted-foreground">Keeps the site and your sign-in working. Always on.</p></div>
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Always on</span>
                </div>
                <ConsentRow
                  title="Analytics, provided by Lovable and Google"
                  description="We count visits without identifying you. Allowing analytics also measures clicks and other actions, and lets Google's analytics use cookies."
                  checked={choices.analytics}
                  disabled={gpc}
                  onChange={(checked) => setChoices((current) => ({ ...current, analytics: checked }))}
                />
                <ConsentRow
                  title="Advertising, provided by Google"
                  description="Allows AdSense to use cookies to show, personalize and measure ads."
                  checked={choices.advertising}
                  disabled={gpc}
                  onChange={(checked) => setChoices((current) => ({ ...current, advertising: checked }))}
                />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => setSettings(false)} className="min-h-11 rounded-sm border border-border px-4 py-3 text-sm font-bold">Back</button>
                <button type="button" onClick={() => save(choices)} className="min-h-11 rounded-sm bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Save choices</button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function ConsentRow({ title, description, checked, disabled, onChange }: {
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0"><p className="text-sm font-bold">{title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p></div>
      <Switch aria-label={title} checked={disabled ? false : checked} disabled={disabled} onCheckedChange={onChange} className="h-7 w-12 shrink-0 data-[state=checked]:bg-primary [&>span]:size-6 [&>span]:data-[state=checked]:translate-x-5" />
    </div>
  );
}
