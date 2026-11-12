"use client"

import { useQuery } from "@tanstack/react-query"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiGetGuardrailTemplates, GuardrailTemplate, KIND_META } from "@/lib/api/guardrails"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (template: GuardrailTemplate) => void
}

export function TemplatesDialog({ open, onOpenChange, onPick }: Props) {
  const query = useQuery({ queryKey: ["guardrail-templates"], queryFn: apiGetGuardrailTemplates, enabled: open })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Starter templates</DialogTitle>
          <DialogDescription className="text-xs">Pick one to review and customise before saving.</DialogDescription>
        </DialogHeader>
        {query.isLoading ? (
          <div className="flex justify-center py-10"><Spinner className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : query.isError ? (
          <p className="py-6 text-center text-xs text-red-600">Could not load templates.</p>
        ) : (
          <ul className="space-y-2">
            {(query.data ?? []).map((t) => (
              <li key={t.key} className="flex items-start justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                  <Badge variant="secondary" className="mt-1.5 text-[10px]">{KIND_META[t.kind].label}</Badge>
                </div>
                <Button size="sm" variant="outline" className="shrink-0 text-xs" onClick={() => onPick(t)}>Use</Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
