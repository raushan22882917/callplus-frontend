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
