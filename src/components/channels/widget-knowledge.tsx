"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation } from "@tanstack/react-query"
import { BookOpen, Search } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Section } from "@/components/app/section"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiCheckWebChatKnowledge } from "@/lib/api/channels"
import {
  DEFAULT_FALLBACK,
  MAX_FALLBACK_LENGTH,
  MAX_QUICK_REPLIES,
  knowledgeErrors,
  parseQuickReplies,
  type WidgetDesign,
} from "./widget-design"
import { AiWrite } from "@/components/ai/ai-write"
import { WidgetLibrary } from "./widget-library"

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-foreground">{label}</p>
        {hint ? <p className="mt-0.5 text-[12.5px] text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch className="shrink-0" checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={label} />
    </div>
  )
}

/** Type a question and see what the chat would find in the knowledge base. No AI call is made. */
function TryAQuestion({ design }: { design: WidgetDesign }) {
  const [question, setQuestion] = React.useState("")
  const check = useMutation({ mutationFn: (q: string) => apiCheckWebChatKnowledge(q) })
  const asked = check.variables
  const empty = check.data && check.data.documents === 0
  const noMatch = check.data && check.data.documents > 0 && check.data.matches.length === 0
  const fallback = design.fallback_message.trim() || DEFAULT_FALLBACK

  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <div>
        <p className="text-[13px] font-medium">Try a question</p>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">See what the chat would find in your documents for a question a visitor might ask.</p>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (question.trim()) check.mutate(question.trim())
        }}
      >
        <Input aria-label="Question to try" value={question} maxLength={500} placeholder="What are your opening hours?" onChange={(e) => setQuestion(e.target.value)} />
        <Button type="submit" size="sm" variant="outline" disabled={!question.trim() || check.isPending}>
          {check.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Search className="mr-1.5 h-3.5 w-3.5" />}
          Check
        </Button>
      </form>

      {check.isError && (
        <p role="alert" className="text-[13px] text-red-600">
          {getApiErrorMessage(check.error, "Couldn't check the knowledge base")}
        </p>
      )}
      {empty && (
        <p className="text-[13px] text-amber-700">
          Your knowledge base has no documents yet, so the chat can only answer from what the AI agent already knows.
        </p>
      )}
      {noMatch && (
        <p className="text-[13px] text-muted-foreground">
          Nothing in your documents matches &ldquo;{asked}&rdquo;.{" "}
          {design.use_knowledge && design.kb_only
            ? <>Visitors would be told: &ldquo;{fallback}&rdquo;</>
            : "The AI would answer from its general instructions, so add a document that covers this."}
        </p>
      )}
      {check.data && check.data.matches.length > 0 && (
        <ul className="space-y-2" aria-label="Matching documents">
          {check.data.matches.map((m, i) => (
            <li key={`${m.title}-${i}`} className="rounded-md bg-stone-50 p-3">
              <p className="flex items-center justify-between gap-3 text-[13px] font-medium">
                <span className="truncate">{m.title}</span>
                {i === 0 ? <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] font-medium text-emerald-700">Best match</span> : null}
              </p>
              <p className="mt-1 line-clamp-3 text-[12.5px] leading-relaxed text-muted-foreground">{m.excerpt}</p>
            </li>
          ))}
        </ul>
      )}
      {check.data && <p className="text-[12px] text-muted-foreground">{check.data.documents} document{check.data.documents === 1 ? "" : "s"} in your knowledge base.</p>}
    </div>
  )
}

export function KnowledgeSections({
  design,
  set,
  canManage,
}: {
  design: WidgetDesign
  set: <K extends keyof WidgetDesign>(key: K, value: WidgetDesign[K]) => void
  canManage: boolean
}) {
  const errors = knowledgeErrors(design)
  const replies = parseQuickReplies(design.quick_replies)

  return (
    <>
      <Section
        className="md:grid-cols-1"
        title="Knowledge base"
        description="Website visitors get the same answers as callers. Use the documents you already have, or add new ones here."
      >
        <div className="space-y-4">
          <div className="divide-y divide-border">
            <Toggle
              label="Answer from my knowledge base"
              hint="Every question is checked against your documents first, and prices, hours and policies are quoted as written. Documents marked internal are never shown to visitors."
              checked={design.use_knowledge}
              onChange={(v) => set("use_knowledge", v)}
              disabled={!canManage}
            />
            {design.use_knowledge && (
              <Toggle
                label="Only answer from the knowledge base"
                hint="If nothing matches, the visitor gets your fallback message instead of a guess."
                checked={design.kb_only}
                onChange={(v) => set("kb_only", v)}
                disabled={!canManage}
              />
            )}
          </div>

          {design.use_knowledge && design.kb_only && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2"><Label htmlFor="w-fallback">Fallback message</Label>{canManage ? <AiWrite kind="message" value={design.fallback_message} onApply={(t) => set("fallback_message", t)} context={{ Purpose: "What a website chat says when it does not know the answer; offer to take the visitor's details" }} /> : null}</div>
              <Textarea
                id="w-fallback"
                rows={2}
                value={design.fallback_message}
                placeholder={DEFAULT_FALLBACK}
                onChange={(e) => set("fallback_message", e.target.value)}
                disabled={!canManage}
                aria-invalid={Boolean(errors.fallback)}
              />
              <p className={errors.fallback ? "text-[12.5px] text-red-600" : "text-[12.5px] text-muted-foreground"} role={errors.fallback ? "alert" : undefined}>
                {errors.fallback ?? `${design.fallback_message.length}/${MAX_FALLBACK_LENGTH}. Sent when no document covers the question.`}
              </p>
            </div>
          )}

          {design.use_knowledge && <WidgetLibrary />}
          {design.use_knowledge && <TryAQuestion design={design} />}

          <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <BookOpen className="h-3.5 w-3.5" aria-hidden />
            Choose which documents the AI may use in{" "}
            <Link href="/guardrails" className="font-medium text-foreground underline underline-offset-2">
              Guardrails &rarr; Knowledge
            </Link>
            .
          </p>
        </div>
      </Section>

      <Section className="md:grid-cols-1" title="Suggested questions" description="Up to four questions visitors can tap to get started. Good for your most common questions.">
        <div className="space-y-2">
          <Label htmlFor="w-quick">Suggestions, one per line</Label>
          <Textarea
            id="w-quick"
            rows={4}
            value={design.quick_replies}
            placeholder={"What are your opening hours?\nHow much does it cost?\nCan I book an appointment?"}
            onChange={(e) => set("quick_replies", e.target.value)}
            disabled={!canManage}
            aria-invalid={Boolean(errors.quick_replies)}
          />
          {errors.quick_replies ? (
            <p role="alert" className="text-[12.5px] text-red-600">
              {errors.quick_replies}
            </p>
          ) : (
            <p className="text-[12.5px] text-muted-foreground">
              {replies.length}/{MAX_QUICK_REPLIES} used.
            </p>
          )}
          {replies.length > 0 && !errors.quick_replies && (
            <div className="flex flex-wrap gap-2 pt-1" aria-label="Suggestion preview">
              {replies.map((q) => (
                <span key={q} className="rounded-full border border-border bg-card px-3 py-1 text-[12.5px]">
                  {q}
                </span>
              ))}
            </div>
          )}
        </div>
      </Section>
    </>
  )
}
