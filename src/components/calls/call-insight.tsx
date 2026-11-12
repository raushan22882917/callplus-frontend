import type { Call } from "@/lib/types/api";

const SENTIMENT_STYLES: Record<string, string> = {
  positive:
    "bg-emerald-50 text-emerald-700 border-emerald-200 ",
  neutral:
    "bg-stone-100 text-stone-700 border-stone-200 ",
  negative:
    "bg-red-50 text-red-700 border-red-200 ",
};

export function SentimentBadge({ sentiment }: { sentiment: Call["sentiment"] }) {
  if (!sentiment) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
        SENTIMENT_STYLES[sentiment] ?? SENTIMENT_STYLES.neutral
      }`}
    >
      {sentiment}
    </span>
  );
}

export function humanizeOutcome(outcome: string | null | undefined): string {
  return outcome ? outcome.replace(/_/g, " ") : "";
}
