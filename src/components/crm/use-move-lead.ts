"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CrmStage, apiMoveLead } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { stageLabel } from "@/components/crm/common";

export function useMoveLead() {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: (v: { id: string; stage: CrmStage; reason?: string }) =>
      apiMoveLead(v.id, v.stage, v.reason),
    onSuccess: (lead) => {
      toast.success(`Moved to ${stageLabel(lead.stage)}`);
      qc.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not move lead")),
  });

  return {
    isPending: mutation.isPending,
    move: (id: string, stage: CrmStage) => {
      let reason: string | undefined;
      if (stage === "lost") {
        const answer = window.prompt("Why was this lead lost? (optional)");
        if (answer === null) return;
        reason = answer.trim() || undefined;
      }
      mutation.mutate({ id, stage, reason });
    },
  };
}
