"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetCampaign,
  apiGetCampaignContacts,
  apiAddCampaignContacts,
  apiLaunchCampaign,
  apiPauseCampaign,
  apiResumeCampaign,
  apiGetCustomers,
  apiGetAIAgent,
  apiUpdateCampaign,
  apiEnrollCampaign,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, Users, Plus, Play, Pause, RefreshCw } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { toast } from "sonner";
import { EmailDraftButton } from "@/components/campaigns/email-draft";
import { SmsDraftButton } from "@/components/campaigns/sms-draft";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function CampaignDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const campaignId = params.id as string;
  const { hasPermission } = useAuthStore();

  const [isAddContactsOpen, setIsAddContactsOpen] = useState(false);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [edits, setEdits] = useState<{ id: string; subject: string; body: string; replyTo: string } | null>(null);
  const [smsEdit, setSmsEdit] = useState<string | null>(null);

  const campaignQuery = useQuery({
    queryKey: ["campaign", campaignId],
    queryFn: () => apiGetCampaign(campaignId),
    enabled: !!campaignId,
  });

  const contactsQuery = useQuery({
    queryKey: ["campaign-contacts", campaignId],
    queryFn: () => apiGetCampaignContacts(campaignId),
    enabled: !!campaignId,
    refetchInterval: (query) => {
      const status = campaignQuery.data?.status;
      return status === "running" ? 4000 : false;
    },
  });

  const customersQuery = useQuery({
    queryKey: ["customers"],
    queryFn: () => apiGetCustomers(100, 0),
  });

  const agentQuery = useQuery({
    queryKey: ["ai-agent", campaignQuery.data?.ai_agent_id],
    queryFn: () => apiGetAIAgent(campaignQuery.data!.ai_agent_id!),
    enabled: !!campaignQuery.data?.ai_agent_id,
  });

  const addContactsMutation = useMutation({
    mutationFn: (ids: string[]) => apiAddCampaignContacts(campaignId, ids),
    onSuccess: (contacts) => {
      toast.success("Audience enrolled", {
        description: `Enrolled ${contacts.length} recipients.`,
      });
      queryClient.invalidateQueries({ queryKey: ["campaign-contacts", campaignId] });
      setIsAddContactsOpen(false);
      setSelectedCustomerIds([]);
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to add audience", {
        description: getApiErrorMessage(err, "Something went wrong. Please try again."),
      });
    },
  });

  const launchMutation = useMutation({
    mutationFn: () => apiLaunchCampaign(campaignId),
    onSuccess: () => {
      toast.success("Broadcast initiated");
      queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not launch the campaign", {
        description: getApiErrorMessage(err, "Please check the campaign and try again."),
      });
    },
  });

  const pauseMutation = useMutation({
    mutationFn: () => apiPauseCampaign(campaignId),
    onSuccess: () => {
      toast.success("Broadcast paused");
      queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => apiResumeCampaign(campaignId),
    onSuccess: () => {
      toast.success("Broadcast resumed");
      queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] });
    },
  });

  const saveEmail = useMutation({
    mutationFn: () => apiUpdateCampaign(campaignId, {
      email_subject: emailDraft.subject.trim(),
      email_body: emailDraft.body.trim(),
      email_reply_to: emailDraft.replyTo.trim() || null,
    }),
    onSuccess: () => {
      toast.success("Email saved")
      setEdits(null)
      queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] })
    },
    onError: (err: ApiErrorLike) => toast.error("Could not save the email", { description: getApiErrorMessage(err) }),
  })

  const saveSms = useMutation({
    mutationFn: () => apiUpdateCampaign(campaignId, { sms_body: (smsEdit ?? campaignQuery.data?.sms_body ?? "").trim() }),
    onSuccess: () => {
      toast.success("SMS saved")
      setSmsEdit(null)
      queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] })
    },
    onError: (err: ApiErrorLike) => toast.error("Could not save the SMS", { description: getApiErrorMessage(err) }),
  })

  const enrollAll = useMutation({
    mutationFn: () => apiEnrollCampaign(campaignId, campaignQuery.data?.channel === "sms" ? "with_phone" : "with_email"),
    onSuccess: (added) => {
      toast.success(`Added ${added.length} ${added.length === 1 ? "person" : "people"}`)
      queryClient.invalidateQueries({ queryKey: ["campaign-contacts", campaignId] })
    },
    onError: (err: ApiErrorLike) => toast.error("Could not add the audience", { description: getApiErrorMessage(err) }),
  })

  const campaign = campaignQuery.data;
  const contacts = contactsQuery.data || [];
  const customers = customersQuery.data || [];
  const isEmail = campaign?.channel === "email";
  const isSms = campaign?.channel === "sms";
  const smsText = smsEdit ?? campaign?.sms_body ?? "";
  const emailDraft = campaign && edits?.id === campaign.id
    ? edits
    : {
        id: campaign?.id || "",
        subject: campaign?.email_subject || "",
        body: campaign?.email_body || "",
        replyTo: campaign?.email_reply_to || "",
      };
  const changeEmail = (patch: Partial<typeof emailDraft>) => {
    if (!campaign) return
    setEdits({ ...emailDraft, ...patch, id: campaign.id })
  }
  const audience = isEmail ? customers.filter((c) => c.email) : customers;
  const missingEmail = isEmail ? customers.length - audience.length : 0;

  const handleToggleCustomer = (id: string) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedCustomerIds.length === audience.length) {
      setSelectedCustomerIds([]);
    } else {
      setSelectedCustomerIds(audience.map((c) => c.id));
    }
  };

  const handleEnroll = () => {
    if (selectedCustomerIds.length === 0) {
      toast.error("Select at least one customer.");
      return;
    }
    addContactsMutation.mutate(selectedCustomerIds);
  };

  const totalRecipients = contacts.length;
  const completedRecipients = contacts.filter((c) => c.status === "completed" || c.status === "sent").length;
  const failedRecipients = contacts.filter((c) => c.status === "failed").length;
  const pendingRecipients = contacts.filter((c) => c.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="h-8 w-8 p-0 text-stone-500 hover:text-stone-900 "
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-stone-900 font-mono">
                {campaign?.name || "Campaign Details"}
              </h1>
              {campaign && <StatusBadge status={campaign.status} />}
            </div>
            <p className="text-xs font-mono text-stone-500">
              ID: #{campaignId.slice(0, 8)} • Channel: {campaign?.channel === "email" ? "EMAIL" : campaign?.channel?.toUpperCase()}
            </p>
          </div>
        </div>

        {campaign && (
          <div className="flex items-center gap-2 font-sans">
            {campaign.status === "draft" && (
              <Button
                size="sm"
                onClick={() => launchMutation.mutate()}
                disabled={launchMutation.isPending || contacts.length === 0}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
              >
                <Play className="mr-1.5 h-3.5 w-3.5" />
                Launch Blast
              </Button>
            )}
            {campaign.status === "running" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => pauseMutation.mutate()}
                disabled={pauseMutation.isPending}
                className="border-stone-200 text-amber-600 text-xs"
              >
                <Pause className="mr-1.5 h-3.5 w-3.5" />
                Pause
              </Button>
            )}
            {campaign.status === "paused" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => resumeMutation.mutate()}
                disabled={resumeMutation.isPending}
                className="border-stone-200 text-emerald-700 text-xs"
              >
                <Play className="mr-1.5 h-3.5 w-3.5" />
                Resume
              </Button>
            )}
            {campaign.status === "draft" && (campaign.channel === "email" || campaign.channel === "sms") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => enrollAll.mutate()}
                disabled={enrollAll.isPending}
                className="text-xs"
              >
                {campaign.channel === "sms" ? "Add everyone with a phone number" : "Add everyone with an email"}
              </Button>
            )}
            {campaign.status === "draft" && (
              <Button
                size="sm"
                onClick={() => setIsAddContactsOpen(true)}
                className="bg-primary hover:bg-primary/85 text-white text-xs"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Audience
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-stone-200 bg-card p-3">
          <span className="text-[11px] font-mono uppercase text-stone-500">
            Total Audience
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-stone-900">{totalRecipients}</p>
        </Card>
        <Card className="border-stone-200 bg-card p-3">
          <span className="text-[11px] font-mono uppercase text-stone-500">
            Dispatched / Sent
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-600">{completedRecipients}</p>
        </Card>
        <Card className="border-stone-200 bg-card p-3">
          <span className="text-[11px] font-mono uppercase text-stone-500">
            Queue Pending
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-amber-600">{pendingRecipients}</p>
        </Card>
        <Card className="border-stone-200 bg-card p-3">
          <span className="text-[11px] font-mono uppercase text-stone-500">
            Delivery Failed
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-red-600">{failedRecipients}</p>
        </Card>
      </div>

      {isSms && campaign && (
        <Card className="border-stone-200 bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold text-stone-900">SMS</CardTitle>
              {(campaign.status === "draft" || campaign.status === "scheduled") && hasPermission("campaigns.manage") && (
                <SmsDraftButton body={smsText} onApply={setSmsEdit} />
              )}
            </div>
            <CardDescription className="text-xs text-stone-500">
              {"{{name}}"} and {"{{first_name}}"} are filled in for each person. &ldquo;Reply STOP to opt out.&rdquo; is added, and numbers that opted out are skipped.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {(campaign.status === "draft" || campaign.status === "scheduled") && hasPermission("campaigns.manage") ? (
              <>
                <Textarea value={smsText} onChange={(e) => setSmsEdit(e.target.value)} rows={4} maxLength={640} aria-label="SMS message" />
                <p className="text-xs text-stone-500">{smsText.length} characters</p>
                <Button size="sm" onClick={() => saveSms.mutate()} disabled={saveSms.isPending || !smsText.trim()}>
                  {saveSms.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                  Save SMS
                </Button>
              </>
            ) : (
              <p className="whitespace-pre-wrap text-[13px] text-stone-700">{campaign.sms_body || "No message"}</p>
            )}
          </CardContent>
        </Card>
      )}

      {isEmail && campaign && (
        <Card className="border-stone-200 bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold text-stone-900">Email</CardTitle>
              {(campaign.status === "draft" || campaign.status === "scheduled") && hasPermission("campaigns.manage") && (
                <EmailDraftButton subject={emailDraft.subject} body={emailDraft.body} onApply={(nextSubject, nextBody) => changeEmail({ subject: nextSubject, body: nextBody })} />
              )}
            </div>
            <CardDescription className="text-xs text-stone-500">
              Each person gets their own copy. {"{{name}}"}, {"{{first_name}}"}, {"{{email}}"} and {"{{phone}}"} are filled in when it sends.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {(campaign.status === "draft" || campaign.status === "scheduled") && hasPermission("campaigns.manage") ? (
              <>
                <div className="space-y-1.5">
                  <Label>Subject</Label>
                  <Input value={emailDraft.subject} onChange={(e) => changeEmail({ subject: e.target.value })} maxLength={200} />
                </div>
                <div className="space-y-1.5">
                  <Label>Message</Label>
                  <Textarea value={emailDraft.body} onChange={(e) => changeEmail({ body: e.target.value })} rows={7} />
                </div>
                <div className="space-y-1.5">
                  <Label>Reply-to</Label>
                  <Input type="email" value={emailDraft.replyTo} onChange={(e) => changeEmail({ replyTo: e.target.value })} placeholder="Optional" />
                </div>
                <Button size="sm" onClick={() => saveEmail.mutate()} disabled={saveEmail.isPending || !emailDraft.subject.trim() || !emailDraft.body.trim()}>
                  {saveEmail.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                  Save email
                </Button>
              </>
            ) : (
              <>
                <p className="font-medium text-stone-900">{campaign.email_subject || "No subject"}</p>
                <p className="whitespace-pre-wrap text-[13px] text-stone-700">{campaign.email_body || "No message"}</p>
                {campaign.email_reply_to && <p className="text-xs text-stone-500">Replies go to {campaign.email_reply_to}</p>}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Contacts Table */}
      <Card className="border-stone-200 bg-card overflow-hidden">
        <CardHeader className="border-b border-stone-200 pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-stone-900">
              Enrolled Recipients & Delivery Log
            </CardTitle>
            <CardDescription className="text-xs text-stone-500">
              {isEmail
                ? "Who was emailed, who is still waiting, and any address that could not be sent"
                : "Per-contact delivery states and call attempt results"}
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => contactsQuery.refetch()}
            className="h-8 text-xs text-stone-500 hover:text-stone-900"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {contactsQuery.isLoading ? (
            <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
              <Spinner className="h-5 w-5 animate-spin text-emerald-600" />
              <span className="text-xs font-mono">Loading audience data...</span>
            </div>
          ) : contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
              <Users className="h-10 w-10 stroke-1 text-stone-400 mb-3" />
              <p className="text-sm font-medium text-stone-700">Audience is empty</p>
              <p className="text-xs text-stone-500 max-w-sm mt-1 mb-4">
                Attach customers from your directory to dispatch this blast campaign.
              </p>
              <Button
                size="sm"
                onClick={() => setIsAddContactsOpen(true)}
                className="bg-primary hover:bg-primary/85 text-white text-xs"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Select Customers
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 text-stone-600 font-mono">
                  <tr>
                    <th className="px-4 py-3 font-medium">RECIPIENT</th>
                    <th className="px-4 py-3 font-medium">DELIVERY STATUS</th>
                    <th className="px-4 py-3 font-medium">LAST ATTEMPT</th>
                    <th className="px-4 py-3 font-medium">WHAT THEY SAID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 font-mono">
                  {contacts.map((contact) => {
                    const cust = customers.find((c) => c.id === contact.customer_id);

                    return (
                      <tr key={contact.id} className="hover:bg-stone-50">
                        <td className="px-4 py-3">
                          <div className="flex flex-col font-sans">
                            <span className="text-stone-900 font-medium">
                              {cust?.name || `Customer #${contact.customer_id.slice(0, 8)}`}
                            </span>
                            <span className="font-mono text-[11px] text-stone-500">
                              {isEmail
                                ? cust?.email || "No email address"
                                : cust?.phone || cust?.email || "No direct phone"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={contact.status} />
                        </td>
                        <td className="px-4 py-3 text-stone-600 text-[11px]">
                          {contact.attempted_at ? formatDate(contact.attempted_at) : "Pending Queue"}
                        </td>
                        <td className="px-4 py-3 font-sans text-[11px] text-stone-700">
                          <ContactResult result={contact.result} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enroll Audience Dialog */}
      <Dialog open={isAddContactsOpen} onOpenChange={setIsAddContactsOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Enroll Audience Recipients</DialogTitle>
            <DialogDescription className="text-stone-500 text-xs">
              {isEmail
                ? "Only customers with an email address can receive this campaign."
                : "Select customer contacts from your directory to receive this campaign."}
              {missingEmail > 0 ? ` ${missingEmail} ${missingEmail === 1 ? "person is" : "people are"} hidden because they have no email.` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-600">
                {selectedCustomerIds.length} of {audience.length} selected
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSelectAll}
                className="h-7 text-xs text-emerald-700 hover:text-emerald-800"
              >
                {audience.length > 0 && selectedCustomerIds.length === audience.length ? "Deselect All" : "Select All"}
              </Button>
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-stone-200 border border-stone-200 rounded-md bg-stone-50/50">
              {audience.length === 0 ? (
                <p className="py-8 text-center text-xs text-stone-500">
                  {isEmail ? "No customers with an email address yet." : "No customers found in directory."}
                </p>
              ) : (
                audience.map((c) => {
                  const isChecked = selectedCustomerIds.includes(c.id);

                  return (
                    <div
                      key={c.id}
                      onClick={() => handleToggleCustomer(c.id)}
                      className={`flex items-center justify-between p-2.5 cursor-pointer hover:bg-stone-100/70 transition-colors ${
                        isChecked ? "bg-emerald-50" : ""
                      }`}
                    >
                      <div>
                        <p className="text-xs font-medium text-stone-900">{c.name}</p>
                        <p className="font-mono text-[11px] text-stone-500">
                          {isEmail ? c.email : c.phone || c.email || "No phone listed"}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="rounded border-stone-300 bg-card text-emerald-700 focus:ring-0"
                      />
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddContactsOpen(false)}
              className="border-stone-200 text-xs text-stone-700"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleEnroll}
              disabled={addContactsMutation.isPending || selectedCustomerIds.length === 0}
              className="bg-primary hover:bg-primary/85 text-white text-xs"
            >
              {addContactsMutation.isPending ? (
                <>
                  <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Enrolling...
                </>
              ) : (
                `Enroll ${selectedCustomerIds.length} Recipients`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ContactResult({ result }: { result: Record<string, unknown> | null }) {
  if (!result || Object.keys(result).length === 0) return <span className="text-stone-400">—</span>
  const answers = (result.answers ?? {}) as Record<string, string>
  const entries = Object.entries(answers)
  const error = typeof result.error === "string" ? result.error : null
  const sentTo = typeof result.to === "string" ? result.to : null
  const subject = typeof result.subject === "string" ? result.subject : null
  return (
    <div className="space-y-1">
      {sentTo && (
        <p>
          Sent to <span className="font-medium text-stone-900">{sentTo}</span>
          {subject ? <span className="text-stone-500"> · {subject}</span> : null}
        </p>
      )}
      {entries.map(([q, a]) => (
        <p key={q}>
          <span className="text-stone-500">{q}</span> <span className="font-medium text-stone-900">{a}</span>
        </p>
      ))}
      {typeof result.summary === "string" && result.summary && <p className="text-stone-500">{result.summary}</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!entries.length && !error && !result.summary && !sentTo && <span className="text-stone-400">—</span>}
    </div>
  )
}
