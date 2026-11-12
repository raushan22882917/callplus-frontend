"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { EmptyState } from "@/components/app/empty-state"
import { PageHeader } from "@/components/app/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiCreateEmailTemplate, apiDeleteEmailTemplate, apiListEmailTemplates } from "@/lib/api/email-studio"
import { useAuthStore } from "@/lib/stores/auth-store"

export default function EmailTemplatesPage() {
  const canManage = useAuthStore((s) => s.hasPermission("campaigns.manage"))
  const queryClient = useQueryClient()
  const templates = useQuery({ queryKey: ["email-templates"], queryFn: apiListEmailTemplates })
  const [name, setName] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [error, setError] = useState("")
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const create = useMutation({
    mutationFn: () => apiCreateEmailTemplate({ name, subject, body }),
    onSuccess: async () => {
      setName("")
      setSubject("")
      setBody("")
      setError("")
      await queryClient.invalidateQueries({ queryKey: ["email-templates"] })
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  })

  const remove = useMutation({
    mutationFn: (id: string) => apiDeleteEmailTemplate(id),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ["email-templates"] }),
  })

  return (
    <div>
      <PageHeader title="Templates" description="Save a subject and message, then start a campaign from it." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <section className="rounded-2xl border border-border bg-card">
          {templates.isLoading ? (
            <p className="px-4 py-8 text-[13px] text-muted-foreground">Loading templates…</p>
          ) : templates.isError ? (
            <p className="px-4 py-8 text-[13px] text-muted-foreground">Templates could not be loaded.</p>
          ) : (templates.data ?? []).length === 0 ? (
            <EmptyState art="generic" title="No saved messages yet" description="Save a subject and message, then start a campaign from it." className="border-0" />
          ) : (
            <ul>
              {templates.data?.map((template) => (
                <li key={template.id} className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-foreground">{template.name}</p>
                    <p className="truncate text-[12.5px] text-muted-foreground">{template.subject}</p>
                  </div>
                  {canManage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      disabled={remove.isPending}
                      onClick={() => {
                        if (confirmId === template.id) {
                          remove.mutate(template.id)
                          setConfirmId(null)
                        } else {
                          setConfirmId(template.id)
                        }
                      }}
                    >
                      {confirmId === template.id ? "Confirm delete" : "Delete"}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        {canManage && (
          <form
            className="space-y-3 rounded-2xl border border-border bg-card p-4"
            onSubmit={(event) => {
              event.preventDefault()
              create.mutate()
            }}
          >
            <h2 className="text-[14px] font-medium text-foreground">New template</h2>
            <div className="space-y-1.5">
              <Label htmlFor="template-name">Name</Label>
              <Input id="template-name" value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-subject">Subject</Label>
              <Input id="template-subject" value={subject} onChange={(event) => setSubject(event.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-body">Message</Label>
              <Textarea id="template-body" value={body} onChange={(event) => setBody(event.target.value)} rows={6} required />
            </div>
            {error && <p className="text-[13px] text-destructive">{error}</p>}
            <Button type="submit" disabled={create.isPending}>Save template</Button>
          </form>
        )}
      </div>
    </div>
  )
}
