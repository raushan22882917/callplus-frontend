import * as React from "react"

/**
 * Channel badges in each service's own colours, so people recognise them at a glance.
 * Each is a rounded tile with a white glyph; size it with a className like `h-9 w-9`.
 */

type Props = { className?: string }

function Tile({ className, fill, children, label }: Props & { fill: string; children: React.ReactNode; label: string }) {
  // One gradient id per badge on the page. A shared id points at the first copy in the document, and when that
  // copy sits in a hidden panel (the inbox list on a phone) every other badge loses its colour.
  const gradient = `bt-${label.replace(/\s/g, "")}-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`
  return (
    <svg viewBox="0 0 40 40" className={className ?? "h-8 w-8"} role="img" aria-label={label}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          {fill.split("|").map((c, i, a) => (
            <stop key={i} offset={a.length === 1 ? 0 : i / (a.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill={`url(#${gradient})`} />
      {children}
    </svg>
  )
}

const W = { fill: "none", stroke: "#fff", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const

export function WhatsAppBadge({ className }: Props) {
  return (
    <Tile className={className} fill="#4be07f|#1faa52" label="WhatsApp">
      <path d="M20 9.500a10.500 10.500 0 0 0-9 15.800L9.500 30.500l5.400-1.400A10.500 10.500 0 1 0 20 9.500Z" {...W} />
      <path d="M16.200 15.300c.3-.6.7-.6 1-.6l1 2.300c-.2.6-.8 1.100-.9 1.400.9 1.700 2.300 3 4 3.800.3-.1.8-.8 1.300-1l2.200 1c0 .6-.2 1.300-.7 1.700-1 1-2.500.9-4.100.1-2.700-1.300-4.500-3.200-5.500-5.700-.5-1.400-.3-2.300.7-3Z" fill="#fff" />
    </Tile>
  )
}

export function SmsBadge({ className }: Props) {
  return (
    <Tile className={className} fill="#5bdd7a|#26b34a" label="SMS">
      <path d="M11 12.500h18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9l-5 4v-4h-4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" fill="#fff" />
      <circle cx="15.500" cy="19" r="1.400" fill="#26b34a" />
      <circle cx="20" cy="19" r="1.400" fill="#26b34a" />
      <circle cx="24.500" cy="19" r="1.400" fill="#26b34a" />
    </Tile>
  )
}

export function EmailBadge({ className }: Props) {
  return (
    <Tile className={className} fill="#5aa9ff|#2f6fe8" label="Email">
      <rect x="9.500" y="12" width="21" height="16" rx="3" fill="#fff" />
      <path d="m10.500 14 9.500 7 9.500-7" fill="none" stroke="#2f6fe8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Tile>
  )
}

export function VoiceBadge({ className }: Props) {
  return (
    <Tile className={className} fill="#3b82f6|#1d4ed8" label="Voice">
      <path d="M13 11.500c0-.8.7-1.500 1.500-1.500h3l1.500 4-2 1.500a10 10 0 0 0 5.500 5.500l1.500-2 4 1.500v3c0 .8-.7 1.500-1.500 1.500C19 25.500 13 19.500 13 11.500Z" fill="#fff" transform="translate(-1 1)" />
    </Tile>
  )
}

export function WebChatBadge({ className }: Props) {
  return (
    <Tile className={className} fill="#22c3a6|#0d8f7a" label="Web chat">
      <path d="M11 12h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H19l-5 4v-4h-3a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2Z" fill="#fff" />
      <path d="M15 19h10M15 22.500h6" stroke="#0d8f7a" strokeWidth="2" strokeLinecap="round" />
    </Tile>
  )
}

export function WebFormBadge({ className }: Props) {
  return (
    <Tile className={className} fill="#3a3a38|#151514" label="Web form">
      <rect x="11" y="9.500" width="18" height="21" rx="3" fill="#fff" />
      <path d="M15 15h10M15 19.500h10M15 24h5" stroke="#151514" strokeWidth="2" strokeLinecap="round" />
    </Tile>
  )
}

export function VoicemailBadge({ className }: Props) {
  return (
    <Tile className={className} fill="#fb6b8a|#e11d48" label="Voicemail">
      <circle cx="14.500" cy="20" r="4.200" {...W} />
      <circle cx="25.500" cy="20" r="4.200" {...W} />
      <path d="M14.500 24.200h11" {...W} />
    </Tile>
  )
}

export const BRAND_BADGES: Record<string, React.ComponentType<Props>> = {
  whatsapp: WhatsAppBadge,
  sms: SmsBadge,
  email: EmailBadge,
  voice: VoiceBadge,
  web_chat: WebChatBadge,
  web_form: WebFormBadge,
  voicemail: VoicemailBadge,
}
