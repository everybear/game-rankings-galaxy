import { ChevronDown } from "lucide-react";
import { RichText } from "@/components/RichText";
import { countWords, splitReviewOpening } from "@/lib/rich-text";

export function ReviewAccordion({ review }: { review: string }) {
  const { opening, remainder } = splitReviewOpening(review);
  const wordCount = countWords(review);
  const minutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="mt-4">
      <RichText text={opening} className="leading-relaxed text-foreground/90" />
      {remainder && (
        <details data-testid="review-accordion" className="group mt-4 rounded-sm border border-border bg-card/40 px-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-bold text-link">
            <span className="flex min-w-0 flex-col items-start gap-1">
              <span className="group-open:hidden">Read full review</span>
              <span className="hidden group-open:inline">Hide full review</span>
              <span className="text-xs font-normal text-muted-foreground">{wordCount} words · {minutes} min read</span>
            </span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div data-testid="review-remainder" className="border-t border-border py-5">
            <RichText text={remainder} className="leading-relaxed text-foreground/80" />
          </div>
        </details>
      )}
    </div>
  );
}
