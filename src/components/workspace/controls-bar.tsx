"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, CalendarClock, Mic, MicOff, Pause, Phone, PhoneForwarded, Play, UserPlus } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import {
  ControlResult,
  HandlerState,
  apiConferenceAdd,
  apiGetAgents,
  apiHold,
  apiMute,
  apiRequestCallback,
  apiReturnToAi,
  apiTakeOver,
  apiTransfer,
} from "@/lib/api/workspace";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { selectClass } from "@/components/workspace/common";

type Kind = "warm" | "cold" | "add" | "callback";

function TargetDialog({ callId, kind, onClose }: { callId: string; kind: Kind | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [userId, setUserId] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const agents = useQuery({ queryKey: ["workspace", "agents"], queryFn: apiGetAgents, enabled: kind !== null && kind !== "callback" });

  const run = useMutation({
    mutationFn: async () => {
      const target = userId ? { user_id: userId } : { phone_number: phone.trim() };
      if (kind === "callback") return apiRequestCallback(callId, { note: note || undefined });
      if (kind === "add") return apiConferenceAdd(callId, target);
      return apiTransfer(callId, { mode: kind === "cold" ? "cold" : "warm", ...target });
    },
    onSuccess: (res) => {
      toast.success(res.detail ?? "Done");
      qc.invalidateQueries({ queryKey: ["workspace"] });
      setUserId("");
      setPhone("");
      setNote("");
      onClose();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Action failed")),
  });

  const title = { warm: "Warm transfer", cold: "Cold transfer", add: "Add to call", callback: "Schedule callback" }[kind ?? "warm"];
  const needsTarget = kind !== "callback";
  const valid = !needsTarget || userId !== "" || /^\+[1-9]\d{6,14}$/.test(phone.trim());

  return (
    <Dialog open={kind !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {kind === "callback"
              ? "Logs a callback commitment and creates a ticket for this customer."
              : kind === "cold"
                ? "The other party joins and you leave the call immediately."
                : "The other party joins the call; you stay on until you hang up."}
          </DialogDescription>
        </DialogHeader>
        {needsTarget ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="tgt-user" className="text-xs">Teammate</Label>
              <select id="tgt-user" className={selectClass} value={userId} onChange={(e) => setUserId(e.target.value)}>
                <option value="">Choose a teammate…</option>
                {(agents.data ?? [])
                  .filter((a) => a.phone_number)
                  .map((a) => (
                    <option key={a.user_id} value={a.user_id}>
                      {a.full_name} ({a.status})
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tgt-phone" className="text-xs">Or phone number (E.164)</Label>
              <Input id="tgt-phone" placeholder="+919876543210" value={phone} disabled={userId !== ""} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="cb-note" className="text-xs">Note</Label>
            <Input id="cb-note" placeholder="Best time to call, what to cover…" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" disabled={!valid || run.isPending} onClick={() => run.mutate()}>
            {run.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ControlsBar({
  callId,
  handler,
  handlerUserId,
  myUserId,
  live,
}: {
  callId: string;
  handler: HandlerState;
  handlerUserId: string | null;
  myUserId: string | undefined;
  live: boolean;
}) {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState<Kind | null>(null);
  const [held, setHeld] = useState(false);
  const [muted, setMuted] = useState(false);

  const done = (res: ControlResult) => {
    setHeld(res.on_hold);
    setMuted(res.muted);
    if (res.detail) toast.success(res.detail);
    qc.invalidateQueries({ queryKey: ["workspace"] });
  };
  const fail = (err: unknown) => toast.error(getApiErrorMessage(err, "Action failed"));

  const takeOver = useMutation({ mutationFn: () => apiTakeOver(callId), onSuccess: done, onError: fail });
  const toAi = useMutation({ mutationFn: () => apiReturnToAi(callId), onSuccess: done, onError: fail });
  const hold = useMutation({ mutationFn: () => apiHold(callId, !held), onSuccess: done, onError: fail });
  const mute = useMutation({ mutationFn: () => apiMute(callId, !muted), onSuccess: done, onError: fail });

  const mine = handler === "human" && (handlerUserId === null || handlerUserId === myUserId);
  const heldByOther = handler === "human" && !mine;
  const spin = (p: boolean) => p && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />;

  return (
    <div role="toolbar" aria-label="Call controls" className="flex flex-wrap items-center gap-2 border-t border-stone-200 p-3">
      {handler === "ai" ? (
        <Button size="sm" className="text-xs" disabled={!live || takeOver.isPending} onClick={() => takeOver.mutate()}>
          {spin(takeOver.isPending)}
          <Phone className="mr-1.5 h-3.5 w-3.5" /> Take over
        </Button>
      ) : (
        <Button size="sm" variant="outline" className="text-xs" disabled={!mine || toAi.isPending} onClick={() => toAi.mutate()}>
          {spin(toAi.isPending)}
          <Bot className="mr-1.5 h-3.5 w-3.5" /> Return to AI
        </Button>
      )}
      <Button size="sm" variant="outline" className="text-xs" disabled={!mine || hold.isPending} onClick={() => hold.mutate()}>
        {held ? <Play className="mr-1.5 h-3.5 w-3.5" /> : <Pause className="mr-1.5 h-3.5 w-3.5" />}
        {held ? "Resume" : "Hold"}
      </Button>
      <Button size="sm" variant="outline" className="text-xs" disabled={!mine || mute.isPending} onClick={() => mute.mutate()}>
        {muted ? <Mic className="mr-1.5 h-3.5 w-3.5" /> : <MicOff className="mr-1.5 h-3.5 w-3.5" />}
        {muted ? "Unmute" : "Mute"}
      </Button>
      <Button size="sm" variant="outline" className="text-xs" disabled={!mine} onClick={() => setDialog("warm")}>
        <PhoneForwarded className="mr-1.5 h-3.5 w-3.5" /> Warm transfer
      </Button>
      <Button size="sm" variant="outline" className="text-xs" disabled={!mine} onClick={() => setDialog("cold")}>
        <PhoneForwarded className="mr-1.5 h-3.5 w-3.5" /> Cold transfer
      </Button>
      <Button size="sm" variant="outline" className="text-xs" disabled={!mine} onClick={() => setDialog("add")}>
        <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Add to call
      </Button>
      <Button size="sm" variant="outline" className="text-xs" onClick={() => setDialog("callback")}>
        <CalendarClock className="mr-1.5 h-3.5 w-3.5" /> Callback
      </Button>
      {heldByOther && <span className="text-[11px] text-stone-500">Another agent is handling this call.</span>}
      <TargetDialog callId={callId} kind={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}
