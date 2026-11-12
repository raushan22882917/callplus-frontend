export function money(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
  } catch {
    return `${currency} ${value.toFixed(2)}`
  }
}

/** "" -> null (no limit); otherwise a number, or NaN if it isn't one. */
export function parseLimit(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === "") return null
  return Number(trimmed)
}

export type BudgetTone = "ok" | "warn" | "danger"

export function budgetTone(percent: number | null | undefined): BudgetTone {
  if (percent == null) return "ok"
  return percent >= 100 ? "danger" : percent >= 80 ? "warn" : "ok"
}

export const TONE_BAR: Record<BudgetTone, string> = {
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  danger: "bg-red-500",
}

export const TONE_TEXT: Record<BudgetTone, string> = {
  ok: "text-emerald-600",
  warn: "text-amber-600",
  danger: "text-red-600",
}
