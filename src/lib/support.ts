/**
 * Where customers write when they need a person. Set NEXT_PUBLIC_SUPPORT_EMAIL to change it without
 * touching code; an empty value hides the email option.
 */
export const SUPPORT_EMAIL: string = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@autobot360.com"

/** A mailto link that opens the person's own mail app with the subject and context already filled in. */
export function supportMailto(subject: string, body: string): string {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
