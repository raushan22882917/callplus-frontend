"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ear, Mic, MicOff, Pause, Phone, PhoneOff, Play, UserMinus, Users } from "lucide-react";
import {
  apiConferenceMemberAction,
  apiEndConference,
  apiGetConference,
  apiJoinConference,
  type ConferenceMember,
  type ConferenceMemberAction,
  type ConferenceRole,
} from "@/lib/api/endpoints";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const ROLE_LABEL: Record<ConferenceRole, string> = {
  caller: "Caller",
  agent: "Team member",
  listen: "Listening in",
  join: "Supervisor",
  "": "Someone",
};

/**
 * The live room of a call the AI handed to a person: who is on it, and controls to mute,
 * hold or remove someone, listen in or join from your phone, or end the call.
 * Shows nothing unless the call is in progress and its room has people in it.
 */
export function ConferencePanel({ callId, live }: { callId: string; live: boolean }) {
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const room = useQuery({
    queryKey: ["call-conference", callId],
    queryFn: () => apiGetConference(callId),
    enabled: live,
    refetchInterval: live ? 4000 : false,
    retry: false,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["call-conference", callId] });
  const fail = (error: unknown) =>
    setMessage({ tone: "error", text: getApiErrorMessage(error, "That didn't work. Please try again.") });

  const memberAction = useMutation({
    mutationFn: ({ member, action }: { member: ConferenceMember; action: ConferenceMemberAction }) =>
      apiConferenceMemberAction(callId, member.member_id, action),
    onSuccess: () => {
      setMessage(null);
      refresh();
    },
    onError: fail,
  });

  const join = useMutation({
    mutationFn: (mode: "listen" | "join") => apiJoinConference(callId, { phone_number: phone, mode }),
    onSuccess: (data) => {
      setMessage({
        tone: "ok",
        text:
          data.mode === "listen"
            ? `Ringing ${data.ringing}. Answer to listen in; nobody on the call will hear you.`
            : `Ringing ${data.ringing}. Answer to join the call.`,
      });
      refresh();
    },
    onError: fail,
  });

  const end = useMutation({
    mutationFn: () => apiEndConference(callId),
    onSuccess: () => {
      setMessage({ tone: "ok", text: "The call has been ended for everyone." });
      refresh();
    },
    onError: fail,
  });

  if (!live || !room.data?.active) return null;
  const members = room.data.members;
  const busy = memberAction.isPending || join.isPending || end.isPending;

  return (
    <Card className="border-emerald-200 bg-card">
      <CardHeader className="pb-3 border-b border-stone-200">
        <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
          <Users className="h-4 w-4 text-emerald-700" />
          Live room
          {room.data.seconds_running != null && (
            <span className="ml-auto text-xs font-normal text-stone-500">
              {formatDuration(room.data.seconds_running)}
            </span>
          )}
        </CardTitle>
        <CardDescription className="text-xs text-stone-500">
          The AI handed this caller to your team. Everyone on the call is listed here.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-4 text-xs">
        <ul className="space-y-2" aria-label="People on the call">
          {members.map((member) => (
            <li
              key={member.member_id}
              className="flex flex-wrap items-center gap-2 rounded-md border border-stone-200 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-stone-900">{ROLE_LABEL[member.role] ?? "Someone"}</p>
                <p className="text-stone-500">
                  {member.number || "Unknown number"}
                  {member.muted && " · muted"}
                  {member.on_hold && " · on hold"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                aria-label={member.muted ? "Unmute" : "Mute"}
                title={member.muted ? "Unmute" : "Mute"}
                onClick={() => memberAction.mutate({ member, action: member.muted ? "unmute" : "mute" })}
              >
                {member.muted ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                aria-label={member.on_hold ? "Take off hold" : "Put on hold"}
                title={member.on_hold ? "Take off hold" : "Put on hold (they can't hear the call)"}
                onClick={() => memberAction.mutate({ member, action: member.on_hold ? "unhold" : "hold" })}
              >
                {member.on_hold ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                aria-label="Remove from the call"
                title="Remove from the call"
                onClick={() => {
                  const who = ROLE_LABEL[member.role]?.toLowerCase() ?? "this person";
                  if (window.confirm(`Remove the ${who} from the call?`)) memberAction.mutate({ member, action: "remove" });
                }}
              >
                <UserMinus className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>

        <div className="space-y-2">
          <label htmlFor="conference-phone" className="text-stone-700 font-medium">
            Your phone number
          </label>
          <Input
            id="conference-phone"
            type="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy || phone.trim().length < 6}
              onClick={() => join.mutate("listen")}
            >
              <Ear className="mr-1.5 h-3.5 w-3.5" />
              Listen in
            </Button>
            <Button size="sm" disabled={busy || phone.trim().length < 6} onClick={() => join.mutate("join")}>
              <Phone className="mr-1.5 h-3.5 w-3.5" />
              Join the call
            </Button>
          </div>
          <p className="text-stone-500">We ring this phone. When you answer, you are put into the call.</p>
        </div>

        {message && (
          <p role="status" className={message.tone === "error" ? "text-red-700" : "text-emerald-800"}>
            {message.text}
          </p>
        )}

        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          className="w-full border-red-200 text-red-700 hover:bg-red-50"
          onClick={() => {
            if (window.confirm("End this call for everyone on it?")) end.mutate();
          }}
        >
          <PhoneOff className="mr-1.5 h-3.5 w-3.5" />
          End call for everyone
        </Button>
      </CardContent>
    </Card>
  );
}
