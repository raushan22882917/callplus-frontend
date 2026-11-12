"use client";

import { languageLabel } from "@/lib/sarvam";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetCampaigns,
  apiCreateCampaign,
  apiLaunchCampaign,
  apiPauseCampaign,
  apiResumeCampaign,
  apiGetAIAgents,
  apiGetTenantMe,
  apiDeclareCallingNumbers,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { StatusDot } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/page-header";
import { StatStrip } from "@/components/app/stat-strip";
import { EmptyState } from "@/components/app/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PhoneCall, ShieldCheck, Sparkles } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { PlanWithAi } from "@/components/campaigns/plan-with-ai";
import { MailboxCard } from "@/components/campaigns/mailbox-card";
import { EmailDraftButton } from "@/components/campaigns/email-draft"
import { EmailAssistant } from "@/components/email/email-assistant";
import { apiGetEmailOverview, apiListEmailTemplates, percent } from "@/lib/api/email-studio";
import { EmailCampaignList } from "@/components/email/campaign-list";
import { EmailGetStarted } from "@/components/email/get-started";
import Link from "next/link";
import { toast } from "sonner";

type CampaignChannel = "voice" | "whatsapp" | "email";

const PLACEHOLDERS = ["{{name}}", "{{first_name}}", "{{email}}", "{{phone}}"] as const;

function channelLabel(channel: string) {
  if (channel === "voice") return "Voice call";
  if (channel === "whatsapp") return "WhatsApp";
  if (channel === "email") return "Email";
  if (channel === "sms") return "SMS";
  return channel;
}

function needsDeclaration(err: unknown) {
  return /declare your calling numbers/i.test(getApiErrorMessage(err, ""));
}

function previewEmail(template: string) {
  return template
    .replaceAll("{{name}}", "Priya Sharma")
    .replaceAll("{{first_name}}", "Priya")
    .replaceAll("{{email}}", "priya@example.com")
    .replaceAll("{{phone}}", "+919876543210");
}

export default function CampaignsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const focusParam = useSearchParams().get("channel");
  const focus: CampaignChannel | null =
    focusParam === "whatsapp" || focusParam === "email" || focusParam === "voice" ? focusParam : null;

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPlanOpen, setIsPlanOpen] = useState(false);
  // A voice campaign can only start once the business has declared its calling numbers.
  const [pendingStart, setPendingStart] = useState<{ id: string; name: string; mode: "launch" | "resume" } | null>(null);
  const [declareChecked, setDeclareChecked] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<CampaignChannel>("voice");
  const [agentId, setAgentId] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  const campaignsQuery = useQuery({
    queryKey: ["campaigns", currentTenant?.id],
    queryFn: apiGetCampaigns,
    enabled: !!currentTenant?.id,
  });

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id,
  });

  const tenantQuery = useQuery({
    queryKey: ["tenant-me", currentTenant?.id],
    queryFn: apiGetTenantMe,
    enabled: !!currentTenant?.id,
  });
  const callingNumbersDeclared = !!tenantQuery.data?.a2p_declared_at;

  const emailOverview = useQuery({
    queryKey: ["email-overview"],
    queryFn: apiGetEmailOverview,
    enabled: focus === "email",
  });

  // "Use in a campaign" on the Templates page arrives as ?template=<id>: open the form with it filled in.
  const templateParam = useSearchParams().get("template");
  const handledTemplate = useRef<string | null>(null);
  useEffect(() => {
    if (!templateParam || handledTemplate.current === templateParam) return;
    handledTemplate.current = templateParam;
    apiListEmailTemplates()
      .then((list) => {
        const found = list.find((item) => item.id === templateParam);
        if (!found) {
          toast.error("That template could not be found");
          return;
        }
        setChannel("email");
        setName(found.name);
        setEmailSubject(found.subject);
        setEmailBody(found.body);
        setIsCreateOpen(true);
      })
      .catch(() => toast.error("Could not open that template"))
      .finally(() => window.history.replaceState(null, "", "/campaigns?channel=email"));
  }, [templateParam]);

  const emailTemplates = useQuery({
    queryKey: ["email-templates"],
    queryFn: apiListEmailTemplates,
    enabled: isCreateOpen && channel === "email",
  });

  const createCampaignMutation = useMutation({
    mutationFn: apiCreateCampaign,
    onSuccess: (newCamp) => {
      toast.success("Campaign created", { description: newCamp.name });
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      setIsCreateOpen(false);
      setName("");
      setEmailSubject("");
      setEmailBody("");
      setReplyTo("");
      setTemplateName("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not create the campaign", {
        description: getApiErrorMessage(err, "Please check the details and try again."),
      });
    },
  });

  const launchMutation = useMutation({
    mutationFn: apiLaunchCampaign,
    onSuccess: () => {
      toast.success("Campaign launched");
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
    },
    onError: (err: ApiErrorLike, campaignId: string) => {
      if (needsDeclaration(err)) {
        setPendingStart({ id: campaignId, name: campaigns.find((c) => c.id === campaignId)?.name ?? "this campaign", mode: "launch" });
        return;
      }
      toast.error("Could not launch the campaign", {
        description: getApiErrorMessage(err, "Please check the campaign and try again."),
      });
    },
  });

  const pauseMutation = useMutation({
    mutationFn: apiPauseCampaign,
    onSuccess: () => {
      toast.success("Campaign paused");
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: apiResumeCampaign,
    onSuccess: () => {
      toast.success("Campaign resumed");
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
    },
    onError: (err: ApiErrorLike, campaignId: string) => {
      if (needsDeclaration(err)) {
        setPendingStart({ id: campaignId, name: campaigns.find((c) => c.id === campaignId)?.name ?? "this campaign", mode: "resume" });
        return;
      }
      toast.error("Could not resume the campaign", {
        description: getApiErrorMessage(err, "Please try again."),
      });
    },
  });

  const declareMutation = useMutation({
    mutationFn: apiDeclareCallingNumbers,
    onSuccess: () => {
      toast.success("Calling numbers declared");
      queryClient.invalidateQueries({ queryKey: ["tenant-me"] });
      const next = pendingStart;
      setPendingStart(null);
      setDeclareChecked(false);
      if (next) (next.mode === "launch" ? launchMutation : resumeMutation).mutate(next.id);
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not save the declaration", {
        description: getApiErrorMessage(err, "Please try again."),
      });
    },
  });

  /** Voice campaigns ask for the declaration first, so nobody hits an error to learn about it. */
  const startCampaign = (camp: { id: string; name: string; channel: string }, mode: "launch" | "resume") => {
    if (camp.channel === "voice" && tenantQuery.data && !callingNumbersDeclared) {
      setPendingStart({ id: camp.id, name: camp.name, mode });
      return;
    }
    (mode === "launch" ? launchMutation : resumeMutation).mutate(camp.id);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createCampaignMutation.mutate({
      name: name.trim(),
      channel,
      ai_agent_id: channel === "voice" ? agentId || agents[0]?.id || null : null,
      whatsapp_template_name: channel === "whatsapp" ? templateName.trim() || null : null,
      email_subject: channel === "email" ? emailSubject.trim() : null,
      email_body: channel === "email" ? emailBody.trim() : null,
      email_reply_to: channel === "email" ? replyTo.trim() || null : null,
      scheduled_at: scheduledAt || null,
    });
  };

  const insertPlaceholder = (token: string) => {
    setEmailBody((current) => (current && !current.endsWith(" ") && !current.endsWith("\n") ? `${current} ${token}` : `${current}${token}`));
  };

  const campaigns = campaignsQuery.data || [];
  const listed = focus ? campaigns.filter((c) => c.channel === focus) : campaigns;
  const agents = agentsQuery.data || [];
  const runningCampaigns = listed.filter((c) => c.status === "running");
  const draftCampaigns = listed.filter((c) => c.status === "draft" || c.status === "scheduled");
  const completedCampaigns = listed.filter((c) => c.status === "completed");

  const canManage = hasPermission("campaigns.manage");
  const openCreate = () => {
    if (focus) setChannel(focus);
    if (agents.length && !agentId) setAgentId(agents[0].id);
    setIsCreateOpen(true);
  };
  const newButton = canManage ? (
    <div className="flex items-center gap-2">
      {focus !== "email" && focus !== "whatsapp" && (
        <Button size="sm" onClick={() => setIsPlanOpen(true)}>
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Plan calls with AI
        </Button>
      )}
      {focus === "email" && (
        <Button size="sm" variant="outline" asChild>
          <Link href="/email/autopilot">Autopilot</Link>
        </Button>
      )}
      <Button size="sm" variant={focus === "email" ? "default" : "outline"} onClick={openCreate}>
        New campaign
      </Button>
    </div>
  ) : null;
  const focusLabel = focus === "whatsapp" ? "WhatsApp" : focus === "email" ? "Email" : null;

  return (
    <div>
      <PlanWithAi open={isPlanOpen} onOpenChange={setIsPlanOpen} />
      {/* The mailbox only matters once email is in play, so voice and WhatsApp work stays at the top. */}
      {focus === null && campaigns.some((c) => c.channel === "email") && <MailboxCard canManage={canManage} />}
      <PageHeader
        title={focusLabel ? `${focusLabel} campaigns` : "Campaigns"}
        count={campaignsQuery.isLoading ? undefined : listed.length}
        description={
          focus === "whatsapp"
            ? "Send an approved WhatsApp template to a list of customers."
            : focus === "email"
              ? "Write it, pick who gets it, and send at the best time. You see who opened and clicked."
              : "Send an AI voice call, a WhatsApp template, or an email to a list of customers, now or on a schedule."
        }
        askAi="Help me plan a campaign: who to contact, what to say and when to send it."
        actions={newButton}
      />

      {focus === "email" && <MailboxCard canManage={canManage} />}

      {focus === "email" && listed.length > 0 && (
        <StatStrip
          items={[
            { label: "Campaigns", value: listed.length, hint: `${runningCampaigns.length} running, ${draftCampaigns.length} waiting` },
            { label: "Emails sent", value: emailOverview.data ? (emailOverview.data.contacts_by_status.sent ?? 0) + (emailOverview.data.contacts_by_status.completed ?? 0) : "–" },
            { label: "Open rate", value: emailOverview.data ? percent(emailOverview.data.opens, emailOverview.data.delivered_basis) : "–", hint: emailOverview.data ? `${emailOverview.data.opens} people` : undefined },
            { label: "Click rate", value: emailOverview.data ? percent(emailOverview.data.clicks, emailOverview.data.delivered_basis) : "–", hint: emailOverview.data ? `${emailOverview.data.clicks} people` : undefined },
          ]}
        />
      )}

      {focus !== "email" && listed.length > 0 && (
        <StatStrip
          items={[
            { label: "Running", value: runningCampaigns.length },
            { label: "Drafts and scheduled", value: draftCampaigns.length },
            { label: "Completed", value: completedCampaigns.length },
            { label: focusLabel ? `${focusLabel} campaigns` : "All campaigns", value: listed.length },
          ]}
        />
      )}

      {campaignsQuery.isLoading ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse border-b border-border bg-stone-50/60 last:border-b-0" />
          ))}
        </div>
      ) : listed.length === 0 && focus === "email" ? (
        <EmailGetStarted canManage={canManage} onNew={openCreate} />
      ) : listed.length === 0 ? (
        <EmptyState
          art="campaigns"
          title={focusLabel ? `No ${focusLabel} campaigns yet` : "No campaigns yet"}
          description={
            focus === "whatsapp"
              ? "Create a campaign that sends an approved WhatsApp template."
              : focus === "email"
                ? "Connect a mailbox, then write the email and choose who receives it."
                : "Pick a channel and an audience, write the message, and send it now or schedule it."
          }
          action={newButton}
        />
      ) : focus === "email" ? (
        <EmailCampaignList
          campaigns={listed}
          stats={emailOverview.data?.campaigns ?? []}
          canManage={canManage}
          busy={launchMutation.isPending || pauseMutation.isPending || resumeMutation.isPending}
          onLaunch={(id) => { const camp = listed.find((c) => c.id === id); if (camp) startCampaign(camp, "launch"); }}
          onPause={(id) => pauseMutation.mutate(id)}
          onResume={(id) => { const camp = listed.find((c) => c.id === id); if (camp) startCampaign(camp, "resume"); }}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sends via</TableHead>
                <TableHead>When</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listed.map((camp) => {
                const assignedAgent = agents.find((a) => a.id === camp.ai_agent_id);
                return (
                  <TableRow key={camp.id}>
                    <TableCell>
                      <Link href={`/campaigns/${camp.id}`} className="text-[13.5px] font-medium hover:underline underline-offset-2">
                        {camp.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-stone-600">{channelLabel(camp.channel)}</TableCell>
                    <TableCell>
                      <StatusDot status={camp.status} />
                    </TableCell>
                    <TableCell className="text-stone-600">
                      {camp.channel === "voice"
                        ? assignedAgent?.name || "Default agent"
                        : camp.channel === "email"
                          ? camp.email_subject || "Email"
                          : camp.whatsapp_template_name || "–"}
                    </TableCell>
                    <TableCell className="text-stone-600">{camp.scheduled_at ? formatDate(camp.scheduled_at) : "On launch"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {camp.status === "draft" && (
                          <Button size="sm" variant="outline" onClick={() => startCampaign(camp, "launch")} disabled={launchMutation.isPending}>
                            Launch
                          </Button>
                        )}
                        {camp.status === "running" && (
                          <Button size="sm" variant="outline" onClick={() => pauseMutation.mutate(camp.id)} disabled={pauseMutation.isPending}>
                            Pause
                          </Button>
                        )}
                        {camp.status === "paused" && (
                          <Button size="sm" variant="outline" onClick={() => startCampaign(camp, "resume")} disabled={resumeMutation.isPending}>
                            Resume
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" asChild className="text-stone-500">
                          <Link href={`/campaigns/${camp.id}`}>Open</Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create Campaign Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className={channel === "email" ? "flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg" : "sm:max-w-md"}>
          <form onSubmit={handleCreate} className={channel === "email" ? "flex min-h-0 flex-1 flex-col" : undefined}>
            <DialogHeader className={channel === "email" ? "px-6 pt-6" : undefined}>
              <DialogTitle>New campaign</DialogTitle>
              <DialogDescription>
                Choose how to reach people. For email, write the message here. You add the audience after it is created.
              </DialogDescription>
            </DialogHeader>

            <div className={channel === "email" ? "min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4" : "space-y-4 py-4"}>
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input
                  placeholder="e.g. Q4 Renewal Broadcast"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                 
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Channel</Label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as Parameters<typeof setChannel>[0])}
                  className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-[13px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                >
                  <option value="voice">Voice call from an AI agent</option>
                  <option value="whatsapp">WhatsApp template message</option>
                  <option value="email">Email</option>
                </select>
              </div>

              {channel === "voice" ? (
                <div className="space-y-1.5">
                  <Label>Agent</Label>
                  {agents.length ? (
                    <select
                      value={agentId || agents[0]?.id || ""}
                      onChange={(e) => setAgentId(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-[13px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      required
                    >
                      {agents.map((ag) => (
                        <option key={ag.id} value={ag.id}>
                          {ag.name} ({languageLabel(ag.language)})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[13px] text-amber-700">
                      Create an agent first, then come back to set up a voice campaign.
                    </p>
                  )}
                </div>
              ) : channel === "whatsapp" ? (
                <div className="space-y-1.5">
                  <Label>WhatsApp template name</Label>
                  <Input
                    placeholder="e.g. account_update_v1"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    required
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {(emailTemplates.data ?? []).length > 0 && (
                    <div className="space-y-1.5">
                      <Label htmlFor="email-template">Saved template</Label>
                      <select
                        id="email-template"
                        defaultValue=""
                        className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-[13px]"
                        onChange={(event) => {
                          const template = emailTemplates.data?.find((item) => item.id === event.target.value)
                          if (!template) return
                          setEmailSubject(template.subject)
                          setEmailBody(template.body)
                        }}
                      >
                        <option value="">Choose a saved message</option>
                        {emailTemplates.data?.map((template) => (
                          <option key={template.id} value={template.id}>{template.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label>Subject</Label>
                    <Input
                      placeholder="e.g. Your appointment on Friday"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      maxLength={200}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <Label htmlFor="campaign-message">Message</Label>
                      <EmailDraftButton
                        subject={emailSubject}
                        body={emailBody}
                        onApply={(nextSubject, nextBody) => {
                          setEmailSubject(nextSubject)
                          setEmailBody(nextBody)
                        }}
                      />
                    </div>
                    <Textarea
                      id="campaign-message"
                      placeholder={"Hi {{first_name}},\n\nThis is a reminder about your visit."}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      maxLength={20000}
                      rows={8}
                      className="min-h-40 resize-y"
                      required
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {PLACEHOLDERS.map((token) => (
                        <button
                          key={token}
                          type="button"
                          onClick={() => insertPlaceholder(token)}
                          className="rounded-full border border-border bg-background px-2 py-1 font-mono text-[11px] text-stone-700 hover:border-primary hover:text-stone-900"
                        >
                          {token}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Reply-to (optional)</Label>
                    <Input
                      type="email"
                      placeholder="replies@yourbusiness.com"
                      value={replyTo}
                      onChange={(e) => setReplyTo(e.target.value)}
                    />
                  </div>
                  <EmailAssistant subject={emailSubject} body={emailBody} onSubject={setEmailSubject} scheduledAt={scheduledAt} onSchedule={(local) => setScheduledAt(local)} />
                  {(emailSubject.trim() || emailBody.trim()) && (
                    <div className="max-h-36 overflow-y-auto rounded-md border border-border bg-background px-3 py-2 text-[12px] text-stone-700">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">Preview for Priya Sharma</p>
                      <p className="mt-1 font-medium text-stone-900">{previewEmail(emailSubject) || "No subject"}</p>
                      <p className="mt-1 whitespace-pre-wrap">{previewEmail(emailBody) || "No message yet"}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Send at (optional)</Label>
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                 
                />
              </div>
            </div>

            <DialogFooter className={channel === "email" ? "border-t border-border px-6 py-4" : undefined}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
               
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createCampaignMutation.isPending}
              >
                {createCampaignMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create campaign"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pendingStart !== null}
        onOpenChange={(open) => {
          if (!open && !declareMutation.isPending) {
            setPendingStart(null);
            setDeclareChecked(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary">
              <ShieldCheck className="h-5 w-5" strokeWidth={1.8} />
            </div>
            <DialogTitle>Declare your calling numbers</DialogTitle>
            <DialogDescription>
              Automated calls need a one-time declaration before {pendingStart?.name ? <strong className="font-medium text-foreground">{pendingStart.name}</strong> : "this campaign"} can{" "}
              {pendingStart?.mode === "resume" ? "resume" : "start"}. You only do this once for the workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-[13px] text-stone-600">
            <p className="flex items-start gap-2">
              <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" strokeWidth={1.8} />
              <span>
                Telecom carriers expect businesses to say which phone numbers place automated or AI-assisted calls. The numbers on your{" "}
                <Link href="/phone-numbers" className="text-primary underline underline-offset-2">Phone numbers</Link> page are the ones used.
              </span>
            </p>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-background/40 p-3 text-foreground">
              <input
                type="checkbox"
                checked={declareChecked}
                onChange={(e) => setDeclareChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary,#2563eb)]"
              />
              <span className="text-[13px] leading-snug">
                I confirm the numbers on this workspace are declared to our phone company for automated calls, and the people we call have agreed to hear from us.
              </span>
            </label>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={declareMutation.isPending}
              onClick={() => {
                setPendingStart(null);
                setDeclareChecked(false);
              }}
            >
              Not now
            </Button>
            <Button type="button" disabled={!declareChecked || declareMutation.isPending} onClick={() => declareMutation.mutate()}>
              {declareMutation.isPending ? (
                <>
                  <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : pendingStart?.mode === "resume" ? (
                "Declare and resume"
              ) : (
                "Declare and launch"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
