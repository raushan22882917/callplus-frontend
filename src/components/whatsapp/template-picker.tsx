"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Send } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api/client";
import { apiListTemplates, apiSendTemplateToThread, apiTemplateLibrary, renderTemplate } from "@/lib/api/whatsapp-templates";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** WhatsApp's 24-hour window has closed: only an approved template can re-open the chat. */
export function TemplatePicker({ conversationId }: { conversationId: string }) {
  const qc = useQueryClient();
  const templates = useQuery({ queryKey: ["wa-templates"], queryFn: () => apiListTemplates() });
  const library = useQuery({ queryKey: ["wa-template-library"], queryFn: apiTemplateLibrary, staleTime: Infinity });
  const approved = (templates.data || []).filter((t) => t.status === "APPROVED");
  const [chosen, setChosen] = useState<string>("");
  const template = approved.find((t) => t.id === chosen);

  const send = useMutation({
    mutationFn: () => apiSendTemplateToThread(conversationId, chosen),
    onSuccess: () => {
      toast.success("Template sent. When they reply, you can chat normally again.");
      setChosen("");
      qc.invalidateQueries({ queryKey: ["channel-thread"] });
      qc.invalidateQueries({ queryKey: ["channel-inbox"] });
    },
    onError: (e) => toast.error("Not sent", { description: getApiErrorMessage(e) }),
  });

  return (
    <div className="space-y-2 border-t border-stone-200 p-3">
      <p className="flex items-start gap-1.5 text-xs text-stone-600">
        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
        It&apos;s been more than 24 hours since this customer wrote, so WhatsApp only allows an approved template. Their name and booking details are filled in automatically.
      </p>
      {approved.length === 0 ? (
        <p className="text-xs text-stone-500">
          No approved templates yet.{" "}
          <Link href="/whatsapp/templates" className="text-emerald-600 underline">
            Create one
          </Link>
          .
        </p>
      ) : (
        <div className="flex items-center gap-2">
          <Select value={chosen} onValueChange={setChosen}>
            <SelectTrigger className="h-9 flex-1 text-sm">
              <SelectValue placeholder="Choose a template" />
            </SelectTrigger>
            <SelectContent>
              {approved.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {library.data?.purposes[t.purpose] && t.purpose !== "custom" ? `${library.data.purposes[t.purpose]} · ` : ""}
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" disabled={!chosen || send.isPending} onClick={() => send.mutate()}>
            {send.isPending ? <Spinner className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="ml-1">Send</span>
          </Button>
        </div>
      )}
      {template && (
        <p className="whitespace-pre-wrap rounded-lg bg-stone-50 p-2 text-xs text-stone-600 ">
          {renderTemplate(template, library.data?.variables)}
        </p>
      )}
    </div>
  );
}
