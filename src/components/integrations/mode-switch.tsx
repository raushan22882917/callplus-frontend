"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { apiSetProviderMode } from "@/lib/api/endpoints";
import type { ProviderModeState } from "@/lib/types/api";
import { cn } from "@/lib/utils";

/**
 * Where a provider runs: on CallPlus's own account (nothing to set up) or on the workspace's own. CallPlus is only
 * offered when the platform owner switched it on; the workspace's own needs its key connected first.
 */
export function ModeSwitch({ state, className }: { state: ProviderModeState; className?: string }) {
  const queryClient = useQueryClient();
  const set = useMutation({
    mutationFn: (mode: "own" | "managed" | null) => apiSetProviderMode(state.provider, mode),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["providers"] }),
    onError: (err: ApiErrorLike) => toast.error("Could not change this", { description: getApiErrorMessage(err, "Please try again.") }),
  });
  const using = state.using;
  const extra = state.managed_extra_minutes;
  const sarvam = state.provider === "sarvam";
  const option = (id: "managed" | "own", label: string, enabled: boolean, hint: string) => (
    <button
      type="button"
      disabled={!enabled || set.isPending}
      title={hint}
      aria-pressed={using === id}
      onClick={() => set.mutate(id)}
      className={cn(
        "flex-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition",
        using === id ? "bg-primary text-white shadow-sm" : "text-stone-600 hover:bg-stone-200/60",
        !enabled && "cursor-not-allowed opacity-40 hover:bg-transparent",
      )}
    >
      {label}
    </button>
  );
  return (
    <div className={cn("space-y-1.5", className)}>
      <div role="group" aria-label={`${state.label} source`} className="flex gap-1 rounded-lg border border-stone-200 bg-stone-100/70 p-1">
        {option("managed", "CallPlus", state.managed_available, state.managed_available ? "Use CallPlus's account: nothing to set up" : "CallPlus's account is not offered for this yet")}
        {option("own", "My own account", state.own_connected, state.own_connected ? "Use your own account and key" : "Connect your own account first")}
      </div>
      <p className="text-[11px] leading-4 text-stone-500">
        {using === "managed"
          ? sarvam
            ? "Using CallPlus. Each AI minute comes out of your plan or wallet."
            : extra > 0
              ? `Using CallPlus. Each call minute counts as ${(1 + extra).toLocaleString(undefined, { maximumFractionDigits: 2 })} minutes.`
              : "Using CallPlus. Nothing to set up; calls count as normal minutes."
          : using === "own"
            ? sarvam
              ? "Using your key. You pay Sarvam. CallPlus does not charge these AI minutes."
              : "Using your own account. You pay the provider directly."
            : state.managed_available
              ? "Choose CallPlus or connect your own account."
              : "Connect your own account to use it."}
      </p>
    </div>
  );
}
