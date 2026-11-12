"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FilePlus2, LayoutTemplate, Pencil, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/app/empty-state"
import { PageHeader } from "@/components/app/page-header"
import { Button } from "@/components/ui/button"
import { TemplateEditor } from "@/components/email/template-editor"
import type { TemplateDraft } from "@/components/email/template-editor"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiDeleteEmailTemplate, apiListEmailTemplates } from "@/lib/api/email-studio"
import { blanksLeft, previewText, STARTER_CATEGORIES, STARTER_TEMPLATES } from "@/lib/email-starters"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"

function Card({ title, subject, body, chip, children }: { title: string; subject: string; body: string; chip?: string; children: React.ReactNode }) {
  const blanks = blanksLeft(`${subject}\n${body}`)
  return (
    <li className="flex flex-col rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate text-[14px] font-medium text-foreground">{title}</h3>
        {chip && <span className="shrink-0 rounded-full bg-foreground/[0.07] px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{chip}</span>}
      </div>
      <p className="mt-2 truncate text-[12.5px] font-medium text-foreground">{previewText(subject)}</p>
      <p className="mt-1 line-clamp-4 text-[12.5px] leading-relaxed text-muted-foreground">{previewText(body).replace(/\s*\n\s*/g, " ")}</p>
      {blanks.length > 0 && <p className="mt-2 text-[11.5px] text-amber-800 dark:text-amber-300">{blanks.length} {blanks.length === 1 ? "blank" : "blanks"} to fill in</p>}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">{children}</div>
    </li>
  )
}

export default function EmailTemplatesPage() {
  const canManage = useAuthStore((s) => s.hasPermission("campaigns.manage"))
  const queryClient = useQueryClient()
  const templates = useQuery({ queryKey: ["email-templates"], queryFn: apiListEmailTemplates })
  const [view, setView] = React.useState<"mine" | "starters">("mine")
  const [category, setCategory] = React.useState<(typeof STARTER_CATEGORIES)[number]>("All")
  const [draft, setDraft] = React.useState<TemplateDraft | null>(null)
  const [confirmId, setConfirmId] = React.useState<string | null>(null)

  const remove = useMutation({
    mutationFn: (id: string) => apiDeleteEmailTemplate(id),
    onSuccess: async () => {
      toast.success("Template deleted")
      await queryClient.invalidateQueries({ queryKey: ["email-templates"] })
    },
    onError: (err) => toast.error("Could not delete it", { description: getApiErrorMessage(err) }),
  })

  const mine = templates.data ?? []
  // With nothing saved yet the starter library is the useful place to land.
  const showing = view === "mine" && !templates.isLoading && mine.length === 0 && !templates.isError ? "starters" : view
  const starters = STARTER_TEMPLATES.filter((t) => category === "All" || t.category === category)

  return (
    <div>
      <PageHeader
        title="Templates"
        description="Save a message once, check it, and start campaigns from it."
        actions={canManage ? (
          <Button size="sm" onClick={() => setDraft({ name: "", subject: "", body: "" })}>
            <FilePlus2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            New template
          </Button>
        ) : null}
      />

      <div role="tablist" aria-label="Template library" className="mb-5 inline-flex rounded-xl border border-border bg-card p-1">
        {([["mine", `My templates${templates.data ? ` (${mine.length})` : ""}`], ["starters", "Starter library"]] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={showing === id}
            onClick={() => setView(id)}
            className={cn("rounded-lg px-3.5 py-1.5 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70", showing === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {label}
          </button>
        ))}
      </div>

      {showing === "mine" ? (
        templates.isLoading ? (
          <p className="rounded-2xl border border-border bg-card px-4 py-8 text-[13px] text-muted-foreground">Loading templates…</p>
        ) : templates.isError ? (
          <p className="rounded-2xl border border-border bg-card px-4 py-8 text-[13px] text-muted-foreground">Templates could not be loaded.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="My templates">
            {mine.map((template) => (
              <Card key={template.id} title={template.name} subject={template.subject} body={template.body}>
                <Button size="sm" asChild>
                  <Link href={`/campaigns?channel=email&template=${template.id}`}>Use in a campaign</Link>
                </Button>
                {canManage && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setDraft({ id: template.id, name: template.name, subject: template.subject, body: template.body })} aria-label={`Edit ${template.name}`}>
                      <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden />Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto text-destructive"
                      disabled={remove.isPending}
                      aria-label={confirmId === template.id ? `Confirm delete ${template.name}` : `Delete ${template.name}`}
                      onClick={() => {
                        if (confirmId === template.id) {
                          remove.mutate(template.id)
                          setConfirmId(null)
                        } else setConfirmId(template.id)
                      }}
                      onBlur={() => setConfirmId((current) => (current === template.id ? null : current))}
                    >
                      <Trash2 className={cn("h-3.5 w-3.5", confirmId === template.id && "mr-1")} aria-hidden />
                      {confirmId === template.id ? "Confirm delete" : <span className="sr-only">Delete</span>}
                    </Button>
                  </>
                )}
              </Card>
            ))}
          </ul>
        )
      ) : (
        <>
          {!templates.isLoading && mine.length === 0 && (
            <EmptyState
              art="generic"
              title="No saved templates yet"
              description="Start from one of these, fill in the blanks, and it is saved here for next time."
              className="mb-5 py-8"
            />
          )}
          <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Category">
            {STARTER_CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
                className={cn("rounded-full border px-3 py-1 text-[12.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70", category === name ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground")}
              >
                {name}
              </button>
            ))}
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Starter templates">
            {starters.map((starter) => (
              <Card key={starter.id} title={starter.name} subject={starter.subject} body={starter.body} chip={starter.category}>
                {canManage ? (
                  <Button size="sm" onClick={() => setDraft({ name: starter.name, subject: starter.subject, body: starter.body })} aria-label={`Customise ${starter.name}`}>
                    <Sparkles className="mr-1 h-3.5 w-3.5" aria-hidden />Customise
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground"><LayoutTemplate className="h-3.5 w-3.5" aria-hidden />Ask someone who manages campaigns to use this</span>
                )}
              </Card>
            ))}
          </ul>
        </>
      )}

      <TemplateEditor draft={draft} onClose={() => setDraft(null)} />
    </div>
  )
}
