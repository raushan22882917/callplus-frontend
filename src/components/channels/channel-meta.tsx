import type { ComponentType } from "react"
import {
  Globe,
  Mail,
  MessageSquare,
  MessagesSquare,
  Phone,
  Smartphone,
  FileText,
  Voicemail as VoicemailIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { BRAND_BADGES } from "./brand-icons"

type IconType = ComponentType<{ className?: string }>

export const CHANNEL_META: Record<string, { label: string; icon: IconType; tone: string }> = {
  voice: { label: "Voice", icon: Phone, tone: "text-blue-600 bg-blue-500/10" },
  whatsapp: {
    label: "WhatsApp",
    icon: MessageSquare,
    tone: "text-emerald-600 bg-emerald-500/10",
  },
  sms: { label: "SMS", icon: Smartphone, tone: "text-sky-600 bg-sky-500/10" },
  email: { label: "Email", icon: Mail, tone: "text-amber-600 bg-amber-500/10" },
  web_chat: {
    label: "Web chat",
    icon: Globe,
    tone: "text-emerald-700 bg-emerald-600/10",
  },
  web_form: {
    label: "Web form",
    icon: FileText,
    tone: "text-stone-700 bg-stone-900/5",
  },
  voicemail: {
    label: "Voicemail",
    icon: VoicemailIcon,
    tone: "text-rose-600 bg-rose-500/10",
  },
}

export const INBOX_CHANNELS = [
  "voice",
  "whatsapp",
  "sms",
  "email",
  "web_chat",
  "web_form",
] as const

export function channelMeta(channel: string) {
  return (
    CHANNEL_META[channel] ?? {
      label: channel,
      icon: MessagesSquare,
      tone: "text-stone-600 bg-stone-500/10",
    }
  )
}

export function ChannelIcon({ channel, className }: { channel: string; className?: string }) {
  const Badge = BRAND_BADGES[channel]
  if (Badge) return <Badge className={cn("h-8 w-8 shrink-0", className)} />
  const meta = channelMeta(channel)
  const Icon = meta.icon
  return (
    <span
      className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]", meta.tone, className)}
      title={meta.label}
    >
      <Icon className="h-4 w-4" />
    </span>
  )
}
