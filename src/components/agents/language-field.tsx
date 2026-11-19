"use client"

import { SARVAM_HEARD_LANGUAGES, SARVAM_SPOKEN_LANGUAGES, languageVoiceNote } from "@/lib/sarvam"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"

export function LanguageField({
  id,
  value,
  onChange,
  label = "Language",
  labelClassName,
  className,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  label?: string
  labelClassName?: string
  className?: string
}) {
  const noteId = `${id}-note`
  const known = SARVAM_SPOKEN_LANGUAGES.some((lang) => lang.value === value)
    || SARVAM_HEARD_LANGUAGES.some((lang) => lang.value === value)
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className={labelClassName}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={noteId}
        className={cn(
          "h-9 w-full rounded-md border border-input bg-card px-2.5 text-[13px] text-foreground focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15",
          className,
        )}
      >
        {/* An agent saved earlier with a language outside India still opens; the owner picks an Indian one. */}
        {!known && value ? <option value={value}>{value} (not available, choose an Indian language)</option> : null}
        <optgroup label="Spoken on the phone">
          {SARVAM_SPOKEN_LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>{lang.label}</option>
          ))}
        </optgroup>
        <optgroup label="Heard, said with a nearby voice">
          {SARVAM_HEARD_LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>{lang.label}</option>
          ))}
        </optgroup>
      </select>
      <p id={noteId} className="text-[12.5px] leading-5 text-muted-foreground">
        {known || !value ? languageVoiceNote(value) : "CallPlus speaks Indian languages only. Choose one from the list."}
      </p>
    </div>
  )
}
