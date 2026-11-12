import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatMoney(amountPaise?: number | null, currency: string = "INR"): string {
  const code = (currency || "INR").toUpperCase()
  if (amountPaise == null) return code === "USD" ? "$0.00" : "₹0.00"
  const major = amountPaise / 100
  return new Intl.NumberFormat(code === "USD" ? "en-US" : "en-IN", {
    style: "currency",
    currency: code,
    minimumFractionDigits: 2,
  }).format(major)
}

/** US cents for a rupee amount, matching the API: half up, and at least one cent. */
/** Matches the API: PayPal's 4.40% + $0.30, 18% GST on that fee, and 3% off the rate when dollars become rupees. Cents round up. */
const FEE_KEEP = 94_808
const FX_KEEP = 97
const FIXED_DRAG = 3_540_000
const CENT_SCALE = 10_000_000

export function usdCentsFromPaise(amountPaise: number, inrPerUsd: number): number {
  if (amountPaise <= 0 || inrPerUsd <= 0) return 0
  const numerator = amountPaise * CENT_SCALE + FIXED_DRAG * inrPerUsd * FX_KEEP
  const denominator = FEE_KEEP * inrPerUsd * FX_KEEP
  return Math.max(Math.ceil(numerator / denominator), 1)
}

/** The dollar charge PayPal collects for a rupee total stored in paise. */
export function formatUsdFromPaise(amountPaise: number, inrPerUsd: number): string {
  return formatMoney(usdCentsFromPaise(amountPaise, inrPerUsd), "USD")
}

export function formatDate(isoString?: string | null): string {
  if (!isoString) return "—"
  try {
    const date = new Date(isoString)
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date)
  } catch {
    return isoString
  }
}

export function formatDuration(seconds?: number | null): string {
  if (seconds == null || isNaN(seconds)) return "0s"
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (mins === 0) return `${secs}s`
  return `${mins}m ${secs}s`
}
