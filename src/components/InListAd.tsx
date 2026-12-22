import { useEffect, useRef, useState } from "react";
import { adsenseClient, adsenseConfigured, adsenseListSlot } from "@/lib/ads";
import { canTrack, onConsentChange } from "@/lib/consent";

const reservedSpace = "flex min-h-[218px] flex-col items-center justify-center text-center";

type AdsenseWindow = Window & {
  adsbygoogle?: Record<string, unknown>[];
};

function AdPreview() {
  return (
    <aside
      aria-label="Advertisement preview"
      data-testid="in-list-ad-preview"
      className="border-y border-border/80 px-4 py-5"
    >
      <div className={reservedSpace}>
        <p className="text-[10px] font-bold uppercase tracking-[.24em] text-muted-foreground">
          Advertisement · layout preview
        </p>
        <p className="mt-5 max-w-md font-display text-2xl uppercase leading-tight text-foreground/75 sm:text-3xl">
          A quiet space for a future sponsor
        </p>
        <p className="mt-3 max-w-sm text-xs leading-relaxed text-muted-foreground">
          No pop-ups, autoplay or surprise page jumps. Nothing is loaded or tracked in this preview.
        </p>
      </div>
    </aside>
  );
}

export function InListAd() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!adsenseConfigured) return;
    let active = true;
    const update = () => {
      void canTrack("advertising").then((value) => {
        if (active) setAllowed(value);
      });
    };
    update();
    const unsubscribe = onConsentChange(update);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!adsenseConfigured || allowed !== true || initialized.current) return;
    initialized.current = true;

    const adWindow = window as AdsenseWindow;
    let script = document.getElementById("gameode-adsense") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "gameode-adsense";
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`;
      document.head.appendChild(script);
    }
    adWindow.adsbygoogle = adWindow.adsbygoogle ?? [];
    adWindow.adsbygoogle.push({});
  }, [allowed]);

  if (!adsenseConfigured) return <AdPreview />;
  if (allowed === false) return null;
  if (allowed === null) {
    return <div aria-label="Advertisement" className="min-h-[250px]" data-testid="in-list-ad-waiting" />;
  }

  return (
    <aside aria-label="Advertisement" data-testid="in-list-ad" className="border-y border-border/80 px-4 py-5">
      <p className="text-[10px] font-bold uppercase tracking-[.24em] text-muted-foreground">Advertisement</p>
      <div className="mt-3 min-h-[218px]">
        <ins
          className="adsbygoogle block min-h-[218px]"
          style={{ display: "block", textAlign: "center" }}
          data-ad-layout="in-article"
          data-ad-format="fluid"
          data-ad-client={adsenseClient}
          data-ad-slot={adsenseListSlot}
        />
      </div>
    </aside>
  );
}
