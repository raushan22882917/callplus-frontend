"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  FIELD_TYPES,
  FORM_PRESETS,
  MAPPABLE_TYPES,
  MAPS_TO_OPTIONS,
  MAX_FIELDS,
  formReport,
  newField,
  slugKey,
  type FieldType,
  type FormField,
  type MapsTo,
} from "./widget-design"

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-2.5 text-[13px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"

const typeLabel = (t: FieldType) => FIELD_TYPES.find((x) => x.id === t)?.label ?? t
const mapsLabel = (m: MapsTo) => MAPS_TO_OPTIONS.find((x) => x.id === m)?.label ?? ""

/** The business designs its own details form here: what to ask, how, and which answer is the visitor's name, phone or email. */
export function FormFieldsBuilder({
  fields,
  onChange,
  disabled,
}: {
  fields: FormField[]
  onChange: (fields: FormField[]) => void
  disabled?: boolean
}) {
  const [open, setOpen] = React.useState<number | null>(null)
  // Keys of questions added in this visit follow their label until someone edits the key; saved ones never change.
  const [fresh, setFresh] = React.useState<Set<string>>(new Set())
  const report = formReport(fields)

  const update = (index: number, patch: Partial<FormField>) => onChange(fields.map((f, i) => (i === index ? { ...f, ...patch } : f)))

  const setLabel = (index: number, label: string) => {
    const current = fields[index]
    if (fresh.has(current.key) || current.key === "") {
      const others = fields.filter((_, i) => i !== index).map((f) => f.key)
      const key = slugKey(label, others)
      setFresh((s) => new Set(s).add(key))
      update(index, { label, key })
    } else update(index, { label })
  }

  const setType = (index: number, type: FieldType) => {
    const f = fields[index]
    const stillValid = f.maps_to === "" || MAPPABLE_TYPES[f.maps_to].includes(type)
    update(index, { type, maps_to: stillValid ? f.maps_to : "" })
  }

  const add = () => {
    if (fields.length >= MAX_FIELDS) return
    const key = slugKey("question", fields.map((f) => f.key))
    setFresh((s) => new Set(s).add(key))
    onChange([...fields, newField({ key, label: "" })])
    setOpen(fields.length)
  }

  const move = (index: number, by: -1 | 1) => {
    const to = index + by
    if (to < 0 || to >= fields.length) return
    const next = [...fields]
    ;[next[index], next[to]] = [next[to], next[index]]
    onChange(next)
    setOpen(to)
  }

  const remove = (index: number) => {
    onChange(fields.filter((_, i) => i !== index))
    setOpen(null)
  }

  const applyPreset = (id: string) => {
    const preset = FORM_PRESETS.find((p) => p.id === id)
    if (!preset) return
    if (fields.length > 0 && !confirm("Replace your current questions with this template?")) return
    onChange(preset.fields.map((f) => ({ ...f })))
    setOpen(null)
  }

  if (fields.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-[13px] text-muted-foreground">Start from a template, then change anything. You decide what visitors are asked.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {FORM_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={disabled}
              onClick={() => (p.id === "blank" ? add() : applyPreset(p.id))}
              className="rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-stone-400 disabled:opacity-50"
            >
              <p className="text-[13.5px] font-medium">{p.name}</p>
              <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{p.blurb}</p>
              {p.fields.length > 0 && <p className="mt-2 text-[12px] text-stone-500">{p.fields.map((f) => f.label).join(" · ")}</p>}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <ol className="space-y-2" aria-label="Questions">
        {fields.map((f, i) => {
          const isOpen = open === i
          const problems = report.perField[i] ?? []
          return (
            <li key={i} className={cn("rounded-lg border bg-card", problems.length ? "border-red-300" : "border-border")}>
              <div className="flex items-center gap-2 px-3 py-2.5">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  aria-expanded={isOpen}
                  aria-controls={`field-editor-${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <ChevronDown className={cn("h-4 w-4 shrink-0 text-stone-400 transition-transform", !isOpen && "-rotate-90")} aria-hidden />
                  <span className="truncate text-[13.5px] font-medium">{f.label.trim() || "Untitled question"}</span>
                  <Badge variant="secondary" className="shrink-0">{typeLabel(f.type)}</Badge>
                  {f.required && <Badge variant="warning" className="shrink-0">Required</Badge>}
                  {f.maps_to && <Badge variant="success" className="shrink-0">{mapsLabel(f.maps_to)}</Badge>}
                </button>
                <div className="flex shrink-0 items-center">
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={`Move “${f.label || "question"}” up`}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={disabled || i === fields.length - 1} onClick={() => move(i, 1)} aria-label={`Move “${f.label || "question"}” down`}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7 hover:text-red-600" disabled={disabled} onClick={() => remove(i)} aria-label={`Remove “${f.label || "question"}”`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {isOpen && (
                <div id={`field-editor-${i}`} className="space-y-4 border-t border-border px-4 py-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={`f-label-${i}`}>Question</Label>
                      <Input id={`f-label-${i}`} value={f.label} maxLength={80} placeholder="e.g. What is your budget?" disabled={disabled} onChange={(e) => setLabel(i, e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`f-type-${i}`}>Answer type</Label>
                      <select id={`f-type-${i}`} className={selectClass} value={f.type} disabled={disabled} onChange={(e) => setType(i, e.target.value as FieldType)}>
                        {FIELD_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <p className="text-[12px] text-muted-foreground">{FIELD_TYPES.find((t) => t.id === f.type)?.hint}</p>
                    </div>
                  </div>

                  {f.type === "select" && (
                    <div className="space-y-1.5">
                      <Label htmlFor={`f-options-${i}`}>Choices</Label>
                      <Textarea id={`f-options-${i}`} rows={4} value={f.options.join("\n")} disabled={disabled} placeholder={"Option one\nOption two"} onChange={(e) => update(i, { options: e.target.value.split("\n") })} />
                      <p className="text-[12px] text-muted-foreground">One per line, 2 to 10 choices.</p>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    {f.type !== "checkbox" && (
                      <div className="space-y-1.5">
                        <Label htmlFor={`f-ph-${i}`}>{f.type === "select" ? "Prompt" : "Placeholder"}</Label>
                        <Input id={`f-ph-${i}`} value={f.placeholder} maxLength={80} disabled={disabled} placeholder={f.type === "select" ? "Choose one" : "Shown inside the box"} onChange={(e) => update(i, { placeholder: e.target.value })} />
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label htmlFor={`f-help-${i}`}>Hint under the question</Label>
                      <Input id={`f-help-${i}`} value={f.help} maxLength={120} disabled={disabled} placeholder="Optional" onChange={(e) => update(i, { help: e.target.value })} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`f-maps-${i}`}>This answer is…</Label>
                    <select id={`f-maps-${i}`} className={selectClass} value={f.maps_to} disabled={disabled} onChange={(e) => update(i, { maps_to: e.target.value as MapsTo })}>
                      {MAPS_TO_OPTIONS.map((m) => {
                        const wrongType = m.id !== "" && !MAPPABLE_TYPES[m.id].includes(f.type)
                        const taken = m.id !== "" && fields.some((o, j) => j !== i && o.maps_to === m.id)
                        return (
                          <option key={m.id} value={m.id} disabled={wrongType || taken}>
                            {m.label}
                            {wrongType ? ` (needs a ${MAPPABLE_TYPES[m.id as Exclude<MapsTo, "">].map((t) => typeLabel(t).toLowerCase()).join(" or ")} answer)` : taken ? " (already used)" : ""}
                          </option>
                        )
                      })}
                    </select>
                    <p className="text-[12px] text-muted-foreground">{MAPS_TO_OPTIONS.find((m) => m.id === f.maps_to)?.hint}</p>
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-md bg-stone-50 px-3 py-2">
                    <div>
                      <p className="text-[13px] font-medium">Required</p>
                      <p className="text-[12px] text-muted-foreground">{f.type === "checkbox" ? "They must tick it to continue." : "They cannot start the chat without answering."}</p>
                    </div>
                    <Switch checked={f.required} onCheckedChange={(v) => update(i, { required: v })} disabled={disabled} aria-label={`${f.label || "Question"} is required`} />
                  </div>

                  <p className="text-[12px] text-stone-500">
                    Saved as <code className="rounded bg-stone-100 px-1 py-0.5">{f.key || "…"}</code> in exports and webhooks.
                  </p>
                </div>
              )}

              {problems.length > 0 && (
                <ul role="alert" className="space-y-0.5 border-t border-red-200 bg-red-50/60 px-4 py-2 text-[12.5px] text-red-700">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="sm" variant="outline" onClick={add} disabled={disabled || fields.length >= MAX_FIELDS}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add a question
        </Button>
        <select aria-label="Start from a template" className={cn(selectClass, "w-auto")} value="" disabled={disabled} onChange={(e) => e.target.value && applyPreset(e.target.value)}>
          <option value="">Start from a template…</option>
          {FORM_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {fields.length}/{MAX_FIELDS} questions
        </span>
      </div>

      {report.warnings.length > 0 && (
        <ul className="space-y-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800" aria-label="Suggestions">
          {report.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
