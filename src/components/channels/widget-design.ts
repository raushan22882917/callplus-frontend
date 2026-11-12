/** What a business can change about the website chat widget, and how it maps to the saved channel config. */

export type WidgetTemplate = "modern" | "minimal" | "bold" | "soft"

/** One question on the visitor's details form, as the business defines it. */
export type FieldType = "text" | "email" | "phone" | "number" | "textarea" | "select" | "checkbox" | "date"
/** Which of the details the platform needs this question answers: it creates the customer, and is who gets called. */
export type MapsTo = "" | "name" | "phone" | "email" | "interest"

export interface FormField {
  key: string
  label: string
  type: FieldType
  required: boolean
  placeholder: string
  help: string
  options: string[]
  maps_to: MapsTo
}

export interface WidgetDesign {
  template: WidgetTemplate
  title: string
  subtitle: string
  color: string
  position: "left" | "right"
  launcher_label: string
  greeting: string
  lead_form: boolean
  show_email: boolean
  show_message: boolean
  require_phone: boolean
  lead_heading: string
  lead_intro: string
  button_label: string
  call_me: boolean
  consent_text: string
  allowed_origins: string
  /** Look the visitor's question up in the knowledge base (on unless switched off). */
  use_knowledge: boolean
  /** Answer only from the knowledge base; otherwise send fallback_message. */
  kb_only: boolean
  fallback_message: string
  /** Suggested questions, one per line. */
  quick_replies: string
  /** The business's own details form. Empty means the classic fixed form. */
  form_fields: FormField[]
  /** The number AI calls to visitors come from; empty chooses automatically. */
  call_from_number: string
}

export const MAX_QUICK_REPLIES = 4
export const MAX_QUICK_REPLY_LENGTH = 60
export const MAX_FALLBACK_LENGTH = 300
export const DEFAULT_FALLBACK = "I don't have that information yet. Please leave your details and a team member will get back to you."

/** The suggested questions typed in the box: trimmed, blanks and repeats removed. */
export function parseQuickReplies(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const line of text.split("\n")) {
    const q = line.trim()
    if (q && !seen.has(q.toLowerCase())) {
      seen.add(q.toLowerCase())
      out.push(q)
    }
  }
  return out
}

/** Problems with the knowledge and suggested-question settings; empty when they can be saved. */
export function knowledgeErrors(d: WidgetDesign): { quick_replies: string | null; fallback: string | null } {
  const replies = parseQuickReplies(d.quick_replies)
  const tooLong = replies.find((q) => q.length > MAX_QUICK_REPLY_LENGTH)
  return {
    quick_replies:
      replies.length > MAX_QUICK_REPLIES
        ? `Use at most ${MAX_QUICK_REPLIES} suggestions.`
        : tooLong
          ? `Keep each suggestion under ${MAX_QUICK_REPLY_LENGTH} characters.`
          : null,
    fallback: d.fallback_message.length > MAX_FALLBACK_LENGTH ? `Keep it under ${MAX_FALLBACK_LENGTH} characters.` : null,
  }
}

export const TEMPLATES: { id: WidgetTemplate; name: string; blurb: string }[] = [
  { id: "modern", name: "Modern", blurb: "Colour header, rounded bubbles. A safe default." },
  { id: "minimal", name: "Minimal", blurb: "White and quiet, with a thin colour accent." },
  { id: "bold", name: "Bold", blurb: "Dark header that makes the brand colour pop." },
  { id: "soft", name: "Soft", blurb: "Gentle tint, airy and friendly." },
]

export const SWATCHES = ["#2563eb", "#0f9d6c", "#e11d48", "#f59e0b", "#7c3aed", "#0891b2", "#151514"]

export const DEFAULT_DESIGN: WidgetDesign = {
  template: "modern",
  title: "Chat with us",
  subtitle: "",
  color: "#2563eb",
  position: "right",
  launcher_label: "",
  greeting: "",
  lead_form: false,
  show_email: true,
  show_message: true,
  require_phone: false,
  lead_heading: "",
  lead_intro: "",
  button_label: "",
  call_me: false,
  consent_text: "",
  allowed_origins: "",
  use_knowledge: true,
  kb_only: false,
  fallback_message: "",
  quick_replies: "",
  form_fields: [],
  call_from_number: "",
}

const str = (v: unknown) => (typeof v === "string" ? v : "")
const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback)

export function designFromConfig(config: Record<string, unknown>): WidgetDesign {
  const template = config.template
  return {
    template: template === "minimal" || template === "bold" || template === "soft" ? template : "modern",
    title: str(config.title) || DEFAULT_DESIGN.title,
    subtitle: str(config.subtitle),
    color: str(config.color) || DEFAULT_DESIGN.color,
    position: config.position === "left" ? "left" : "right",
    launcher_label: str(config.launcher_label),
    greeting: str(config.greeting),
    lead_form: bool(config.lead_form, false),
    show_email: bool(config.show_email, true),
    show_message: bool(config.show_message, true),
    require_phone: bool(config.require_phone, false),
    lead_heading: str(config.lead_heading),
    lead_intro: str(config.lead_intro),
    button_label: str(config.button_label),
    call_me: bool(config.call_me, false),
    consent_text: str(config.consent_text),
    allowed_origins: Array.isArray(config.allowed_origins) ? (config.allowed_origins as string[]).join("\n") : "",
    use_knowledge: bool(config.use_knowledge, true),
    kb_only: bool(config.kb_only, false),
    fallback_message: str(config.fallback_message),
    quick_replies: Array.isArray(config.quick_replies) ? (config.quick_replies as unknown[]).filter((q): q is string => typeof q === "string").join("\n") : "",
    form_fields: Array.isArray(config.form_fields) ? (config.form_fields as unknown[]).map(readField).filter((f): f is FormField => f !== null) : [],
    call_from_number: str(config.call_from_number),
  }
}

/** The keys this page owns. Merged over the saved config so other settings (country limits, call caps) survive. */
export function designToConfig(d: WidgetDesign): Record<string, unknown> {
  return {
    template: d.template,
    title: d.title.trim(),
    subtitle: d.subtitle.trim(),
    color: d.color.trim(),
    position: d.position,
    launcher_label: d.launcher_label.trim(),
    greeting: d.greeting.trim(),
    lead_form: d.lead_form,
    show_email: d.show_email,
    show_message: d.show_message,
    require_phone: d.require_phone,
    lead_heading: d.lead_heading.trim(),
    lead_intro: d.lead_intro.trim(),
    button_label: d.button_label.trim(),
    call_me: d.call_me,
    consent_text: d.consent_text.trim(),
    allowed_origins: d.allowed_origins
      .split("\n")
      .map((l) => l.trim().replace(/\/+$/, ""))
      .filter(Boolean),
    use_knowledge: d.use_knowledge,
    kb_only: d.use_knowledge && d.kb_only,
    fallback_message: d.fallback_message.trim(),
    quick_replies: parseQuickReplies(d.quick_replies).slice(0, MAX_QUICK_REPLIES),
    form_fields: d.form_fields.map(cleanField),
    call_from_number: d.call_from_number.trim(),
  }
}

/** What the widget script receives in preview mode (the server normally supplies this). */
export function previewConfig(d: WidgetDesign, business: string) {
  return {
    ...designToConfig(d),
    fields: effectiveFields(d),
    consent_text: (d.consent_text.trim() || "I agree that {business} may call me on this number about my enquiry.").replace("{business}", business),
  }
}

// --- The details form ---------------------------------------------------------------------------------

export const MAX_FIELDS = 12
export const MAX_OPTIONS = 10
export const FIELD_LABEL_MAX = 80
export const FIELD_KEY = /^[a-z][a-z0-9_]{0,31}$/

export const FIELD_TYPES: { id: FieldType; label: string; hint: string }[] = [
  { id: "text", label: "Short answer", hint: "A line of text" },
  { id: "textarea", label: "Long answer", hint: "Several lines of text" },
  { id: "email", label: "Email", hint: "Checked to look like an email address" },
  { id: "phone", label: "Phone number", hint: "Checked and saved with the country code" },
  { id: "number", label: "Number", hint: "Quantities, budgets, ages" },
  { id: "select", label: "Dropdown", hint: "Choose one of your options" },
  { id: "checkbox", label: "Tick box", hint: "Yes or no" },
  { id: "date", label: "Date", hint: "Pick a day" },
]

export const MAPS_TO_OPTIONS: { id: MapsTo; label: string; hint: string }[] = [
  { id: "", label: "Just save the answer", hint: "Kept with the lead under your own label" },
  { id: "name", label: "Their name", hint: "Used as the customer's name" },
  { id: "phone", label: "Their phone number", hint: "Where the AI agent calls, if they ask for a call" },
  { id: "email", label: "Their email", hint: "Used to recognise returning visitors" },
  { id: "interest", label: "What they want", hint: "Shown as the main request" },
]

/** Only these types can stand for each detail. */
export const MAPPABLE_TYPES: Record<Exclude<MapsTo, "">, FieldType[]> = {
  name: ["text"],
  phone: ["phone"],
  email: ["email"],
  interest: ["text", "textarea", "select"],
}

export function newField(over: Partial<FormField> = {}): FormField {
  return { key: "", label: "", type: "text", required: false, placeholder: "", help: "", options: [], maps_to: "", ...over }
}

/** "Company size" -> company_size, made unique among `taken`. */
export function slugKey(label: string, taken: string[]): string {
  let base = label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28)
  if (!base || !/^[a-z]/.test(base)) base = `field_${base}`.replace(/_+$/g, "") || "field"
  let key = base.slice(0, 32)
  for (let n = 2; taken.includes(key); n++) key = `${base.slice(0, 28)}_${n}`
  return key
}

function readField(raw: unknown): FormField | null {
  if (!raw || typeof raw !== "object") return null
  const r = raw as Record<string, unknown>
  const type = FIELD_TYPES.some((t) => t.id === r.type) ? (r.type as FieldType) : "text"
  const maps = MAPS_TO_OPTIONS.some((m) => m.id === r.maps_to) ? (r.maps_to as MapsTo) : ""
  return {
    key: str(r.key),
    label: str(r.label),
    type,
    required: r.required === true,
    placeholder: str(r.placeholder),
    help: str(r.help),
    options: Array.isArray(r.options) ? (r.options as unknown[]).filter((o): o is string => typeof o === "string") : [],
    maps_to: maps,
  }
}

/** What is saved: trimmed, and only the settings that mean something for the type. */
export function cleanField(f: FormField): FormField {
  const options = f.type === "select" ? [...new Set(f.options.map((o) => o.trim()).filter(Boolean))] : []
  return {
    key: f.key.trim(),
    label: f.label.trim(),
    type: f.type,
    required: f.required,
    placeholder: f.type === "checkbox" ? "" : f.placeholder.trim(),
    help: f.help.trim(),
    options,
    maps_to: f.maps_to,
  }
}

/** The fixed form every business had before designing its own. Mirrors the server, so the preview matches. */
export function classicFields(d: Pick<WidgetDesign, "require_phone" | "show_email" | "show_message">): FormField[] {
  const out: FormField[] = [
    newField({ key: "name", label: "Your name", required: true, placeholder: "Your full name", maps_to: "name" }),
    newField({
      key: "phone",
      label: d.require_phone || !d.show_email ? "Phone number" : "Phone number (or email below)",
      type: "phone",
      required: d.require_phone,
      placeholder: "+91 98765 43210",
      help: "Include your country code, like +91",
      maps_to: "phone",
    }),
  ]
  if (d.show_email) out.push(newField({ key: "email", label: "Email (optional)", type: "email", placeholder: "you@company.com", maps_to: "email" }))
  if (d.show_message) out.push(newField({ key: "interest", label: "How can we help? (optional)", type: "textarea", placeholder: "Tell us a little about what you need", maps_to: "interest" }))
  return out
}

export function effectiveFields(d: WidgetDesign): FormField[] {
  const own = d.form_fields.map(cleanField).filter((f) => f.label && FIELD_KEY.test(f.key))
  return own.length ? own : classicFields(d)
}

/** Problems with one question; empty when it can be saved. Mirrors the server's checks. */
export function fieldProblems(f: FormField, all: FormField[]): string[] {
  const problems: string[] = []
  const label = f.label.trim()
  if (!label) problems.push("Give it a label.")
  else if (label.length > FIELD_LABEL_MAX) problems.push(`Keep the label under ${FIELD_LABEL_MAX} characters.`)
  if (!FIELD_KEY.test(f.key)) problems.push("The key must start with a letter and use only lowercase letters, digits and underscores.")
  else if (all.filter((o) => o.key === f.key).length > 1) problems.push("Another question already uses this key.")
  if (f.type === "select") {
    const options = f.options.map((o) => o.trim()).filter(Boolean)
    if (new Set(options).size < 2) problems.push("Add at least two choices.")
    else if (new Set(options).size > MAX_OPTIONS) problems.push(`Use at most ${MAX_OPTIONS} choices.`)
    else if (options.some((o) => o.length > 60)) problems.push("Keep each choice under 60 characters.")
  }
  if (f.maps_to) {
    if (!MAPPABLE_TYPES[f.maps_to].includes(f.type)) problems.push(`A ${f.maps_to} question must be a ${MAPPABLE_TYPES[f.maps_to].map((t) => FIELD_TYPES.find((x) => x.id === t)?.label.toLowerCase()).join(" or ")}.`)
    if (all.filter((o) => o.maps_to === f.maps_to).length > 1) problems.push(`Only one question can be the visitor's ${f.maps_to}.`)
  }
  return problems
}

/** Everything wrong with the whole form, plus gentle warnings that do not block saving. */
export function formReport(fields: FormField[]): { blocking: boolean; warnings: string[]; perField: string[][] } {
  const perField = fields.map((f) => fieldProblems(f, fields))
  const warnings: string[] = []
  if (fields.length > MAX_FIELDS) perField[0] = [...(perField[0] ?? []), `Use at most ${MAX_FIELDS} questions.`]
  if (fields.length > 0) {
    if (!fields.some((f) => f.maps_to === "phone" || f.maps_to === "email")) warnings.push("Nothing here is marked as a phone number or email, so you will not be able to follow up or call these visitors.")
    if (!fields.some((f) => f.maps_to === "phone")) warnings.push("Without a phone question, the Call me button cannot know which number to ring.")
    if (!fields.some((f) => f.maps_to === "name")) warnings.push("No question is marked as their name, so leads will be called \u201cWebsite visitor\u201d.")
  }
  return { blocking: perField.some((p) => p.length > 0) || fields.length > MAX_FIELDS, warnings, perField }
}

/** Ready-made starting points. Keys are fixed so exports stay tidy. */
export const FORM_PRESETS: { id: string; name: string; blurb: string; fields: FormField[] }[] = [
  {
    id: "contact",
    name: "Contact basics",
    blurb: "Name, phone and email. Works for most businesses.",
    fields: [
      newField({ key: "name", label: "Your name", required: true, maps_to: "name", placeholder: "Your full name" }),
      newField({ key: "phone", label: "Phone number", type: "phone", required: true, maps_to: "phone", placeholder: "+91 98765 43210", help: "Include your country code" }),
      newField({ key: "email", label: "Email", type: "email", maps_to: "email", placeholder: "you@company.com" }),
    ],
  },
  {
    id: "enquiry",
    name: "Enquiry",
    blurb: "Contact details plus what they are looking for.",
    fields: [
      newField({ key: "name", label: "Your name", required: true, maps_to: "name" }),
      newField({ key: "phone", label: "Phone number", type: "phone", required: true, maps_to: "phone", help: "Include your country code" }),
      newField({ key: "service", label: "What do you need?", type: "select", required: true, options: ["Pricing", "A demo", "Support", "Something else"] }),
      newField({ key: "message", label: "Tell us more", type: "textarea", maps_to: "interest" }),
    ],
  },
  {
    id: "booking",
    name: "Booking request",
    blurb: "A date, a party size and contact details.",
    fields: [
      newField({ key: "name", label: "Your name", required: true, maps_to: "name" }),
      newField({ key: "phone", label: "Phone number", type: "phone", required: true, maps_to: "phone", help: "Include your country code" }),
      newField({ key: "preferred_date", label: "Preferred date", type: "date", required: true }),
      newField({ key: "guests", label: "Number of people", type: "number" }),
      newField({ key: "notes", label: "Anything we should know?", type: "textarea", maps_to: "interest" }),
    ],
  },
  { id: "blank", name: "Start blank", blurb: "Add only the questions you want.", fields: [] },
]

// --- Where it runs --------------------------------------------------------------------------------------

/** The websites typed one per line: valid origins, plus anything that would silently lock the site out. */
export function parseOrigins(text: string): { origins: string[]; invalid: string[] } {
  const lines = text.split("\n").map((l) => l.trim().replace(/\/+$/, "")).filter(Boolean)
  const valid = (o: string) => /^https?:\/\/[^\s/?#]+$/i.test(o)
  return { origins: lines.filter(valid), invalid: lines.filter((l) => !valid(l)) }
}

/** "2 minutes ago", for the install check. */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (Number.isNaN(seconds)) return ""
  if (seconds < 60) return "just now"
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"} ago`
  return `${Math.round(hours / 24)} days ago`
}
