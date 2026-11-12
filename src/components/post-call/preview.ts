export const SMS_LIMIT = 320
export const SMS_SEGMENT = 160

const SAMPLE = { business: "Apna Salon", name: "Sam", summary: "You booked a haircut for today at 3 pm." }

/** The same replacement the server does: only {business}, {name} and {summary}. */
export function fillTemplate(template: string, values: { business?: string; name?: string; summary?: string } = {}): string {
  const all = { ...SAMPLE, ...values }
  return template
    .replace(/\{(business|name|summary)\}/g, (_, key: keyof typeof SAMPLE) => all[key])
    .replace(/\s+/g, " ")
    .trim()
}

export function smsSegments(text: string): number {
  return Math.max(1, Math.ceil(text.length / SMS_SEGMENT))
}

export function previewSms(template: string, withSummary: boolean, business?: string): string {
  const text = fillTemplate(template, { summary: withSummary ? SAMPLE.summary : "", business })
  return text.length <= SMS_LIMIT ? text : text.slice(0, SMS_LIMIT - 1).trimEnd() + "…"
}
