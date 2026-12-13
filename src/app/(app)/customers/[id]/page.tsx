"use client";

import { languageLabel } from "@/lib/sarvam";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetCustomer,
  apiUpdateCustomer,
  apiGetCalls,
  apiGetTickets,
  apiCreateCall,
  apiCreateTicket,
  apiGetAIAgents,
  apiGetPhoneNumbers,
  apiGetCustomerDossier,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate, formatDuration } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, PhoneCall, Ticket as TicketIcon, Clock, Plus, ArrowUpRight, Edit2, X } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { toast } from "sonner";

export default function CustomerProfilePage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const customerId = params.id as string;
  const { hasPermission } = useAuthStore();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [tagsInput, setTagsInput] = useState("");

  // Modals for quick call & quick ticket
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [fromNumber, setFromNumber] = useState("");

  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketPriority, setTicketPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");

  const customerQuery = useQuery({
    queryKey: ["customer", customerId],
    queryFn: async () => {
      const data = await apiGetCustomer(customerId);
      setName(data.name);
      setPhone(data.phone || "");
      setEmail(data.email || "");
      setTagsInput(data.tags?.join(", ") || "");
      return data;
    },
    enabled: !!customerId,
  });

  const callsQuery = useQuery({
    queryKey: ["calls", "customer", customerId],
    queryFn: () => apiGetCalls(100, 0),
    enabled: !!customerId,
    select: (calls) => calls.filter((c) => c.customer_id === customerId),
  });

  const ticketsQuery = useQuery({
    queryKey: ["tickets", "customer", customerId],
    queryFn: () => apiGetTickets(100, 0),
    enabled: !!customerId,
    select: (tickets) => tickets.filter((t) => t.customer_id === customerId),
  });

  const agentsQuery = useQuery({
    queryKey: ["ai-agents"],
    queryFn: apiGetAIAgents,
  });

  const phoneNumbersQuery = useQuery({
    queryKey: ["phone-numbers"],
    queryFn: apiGetPhoneNumbers,
  });

  const dossierQuery = useQuery({
    queryKey: ["customer-dossier", customerId],
    queryFn: () => apiGetCustomerDossier(customerId),
    enabled: !!customerId,
  });

  const updateCustomerMutation = useMutation({
    mutationFn: (data: { name: string; phone: string | null; email: string | null; tags: string[] }) =>
      apiUpdateCustomer(customerId, data),
    onSuccess: (updated) => {
      toast.success("Customer profile updated");
      queryClient.setQueryData(["customer", customerId], updated);
      setIsEditing(false);
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to update profile", {
        description: getApiErrorMessage(err, "Please check details."),
      });
    },
  });

  const createCallMutation = useMutation({
    mutationFn: apiCreateCall,
    onSuccess: (call) => {
      toast.success("Outbound call queued", { description: `Call ID: ${call.id}` });
      setIsCallModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["calls"] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Call failed to launch", {
        description: getApiErrorMessage(err, "Check the phone number and try again."),
      });
    },
  });

  const createTicketMutation = useMutation({
    mutationFn: apiCreateTicket,
    onSuccess: (ticket) => {
      toast.success("Ticket logged", { description: `#${ticket.id.slice(0, 8)}` });
      setIsTicketModalOpen(false);
      setTicketSubject("");
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to create ticket", {
        description: getApiErrorMessage(err, "Something went wrong. Please try again."),
      });
    },
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    updateCustomerMutation.mutate({
      name: name.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      tags,
    });
  };

  const handleLaunchCall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer?.phone || !selectedAgentId || !fromNumber) {
      toast.error("Customer phone number, caller ID, and AI agent are required.");
      return;
    }
    createCallMutation.mutate({
      direction: "outbound",
      customer_id: customerId,
      to_number: customer.phone,
      from_number: fromNumber,
      ai_agent_id: selectedAgentId,
    });
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim()) return;
    createTicketMutation.mutate({
      customer_id: customerId,
      subject: ticketSubject.trim(),
      priority: ticketPriority,
    });
  };

  const customer = customerQuery.data;
  const customerCalls = callsQuery.data || [];
  const customerTickets = ticketsQuery.data || [];
  const messages = dossierQuery.data?.messages || [];
  const consents = dossierQuery.data?.consents || [];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="h-8 w-8 p-0 text-stone-400 hover:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-stone-900">
              {customer?.name || "Customer Profile"}
            </h1>
            <p className="text-xs font-mono text-stone-500">
              ID: #{customerId.slice(0, 8)} • Member since {customer ? formatDate(customer.created_at) : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission("calls.manage") && customer?.phone && (
            <Button
              size="sm"
              onClick={() => {
                if (phoneNumbersQuery.data?.length && !fromNumber) {
                  setFromNumber(phoneNumbersQuery.data[0].e164_number);
                }
                if (agentsQuery.data?.length && !selectedAgentId) {
                  setSelectedAgentId(agentsQuery.data[0].id);
                }
                setIsCallModalOpen(true);
              }}
              className="bg-primary hover:bg-primary/85 text-white text-xs"
            >
              <PhoneCall className="mr-1.5 h-3.5 w-3.5" />
              Call Customer
            </Button>
          )}
          {hasPermission("tickets.manage") && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsTicketModalOpen(true)}
              className="border-stone-200 text-xs text-stone-700 hover:text-stone-900"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Log Ticket
            </Button>
          )}
        </div>
      </div>

      {customerQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full bg-stone-200" />
          <Skeleton className="h-96 w-full bg-stone-200" />
        </div>
      ) : !customer ? (
        <Card className="border-stone-200 bg-card p-8 text-center text-stone-500">
          Customer not found or access denied.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Profile Info Card */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="border-stone-200 bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-stone-200">
                <div>
                  <CardTitle className="text-sm font-semibold text-stone-900">
                    Contact Details
                  </CardTitle>
                  <CardDescription className="text-xs text-stone-500">
                    Primary identity and metadata
                  </CardDescription>
                </div>
                {!isEditing ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                    className="h-7 w-7 p-0 text-stone-500 hover:text-stone-900 "
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(false)}
                    className="h-7 w-7 p-0 text-stone-500 hover:text-stone-900 "
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </CardHeader>
              <CardContent className="pt-4">
                {!isEditing ? (
                  <div className="space-y-3 text-xs">
                    <div className="space-y-1">
                      <span className="font-mono text-[10px] uppercase text-stone-500">
                        Full Name
                      </span>
                      <p className="font-semibold text-stone-900">{customer.name}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="font-mono text-[10px] uppercase text-stone-500">
                        Phone Number
                      </span>
                      <p className="font-mono text-stone-700">
                        {customer.phone || <span className="text-stone-400">Unspecified</span>}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <span className="font-mono text-[10px] uppercase text-stone-500">
                        Email Address
                      </span>
                      <p className="font-mono text-stone-700">
                        {customer.email || <span className="text-stone-400">Unspecified</span>}
                      </p>
                    </div>

                    {customer.preferences && customer.preferences.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <span className="font-mono text-[10px] uppercase text-stone-500">
                          Remembered by the AI
                        </span>
                        <ul className="list-disc pl-4 pt-1 text-xs text-stone-700 space-y-0.5">
                          {customer.preferences.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-1 pt-1">
                      <span className="font-mono text-[10px] uppercase text-stone-500">
                        Categorization Tags
                      </span>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {customer.tags && customer.tags.length > 0 ? (
                          customer.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded bg-stone-100 border border-stone-200 px-1.5 py-0.5 text-[10px] font-mono text-stone-700"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-stone-400 font-mono text-[11px]">No tags assigned</span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveProfile} className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-stone-700">Name</Label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="text-xs"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-stone-700">Phone</Label>
                      <Input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-stone-700">Email</Label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-stone-700">Tags (comma separated)</Label>
                      <Input
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        className="font-mono text-xs"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button
                        type="submit"
                        disabled={updateCustomerMutation.isPending}
                        className="w-full bg-primary hover:bg-primary/85 text-white text-xs"
                      >
                        {updateCustomerMutation.isPending ? (
                          <Spinner className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Save Changes"
                        )}
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Activity Tabs (Calls & Tickets) */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="calls" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-stone-100 border border-stone-200 sm:grid-cols-4">
                <TabsTrigger value="calls" className="text-xs data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-2xs">
                  Calls ({customerCalls.length})
                </TabsTrigger>
                <TabsTrigger value="messages" className="text-xs data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-2xs">
                  Messages ({messages.length})
                </TabsTrigger>
                <TabsTrigger value="tickets" className="text-xs data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-2xs">
                  Tickets ({customerTickets.length})
                </TabsTrigger>
                <TabsTrigger value="consent" className="text-xs data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-2xs">
                  Consent ({consents.length})
                </TabsTrigger>
              </TabsList>

              {/* Calls Tab */}
              <TabsContent value="calls" className="mt-4">
                <Card className="border-stone-200 bg-card">
                  <CardContent className="p-3">
                    {customerCalls.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
                        <PhoneCall className="h-8 w-8 stroke-1 text-stone-400 mb-2" />
                        <p className="text-xs text-stone-500">No calls recorded for this customer.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-stone-200 font-mono text-xs">
                        {customerCalls.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between p-2.5 hover:bg-stone-50 rounded"
                          >
                            <div className="flex items-center gap-3">
                              <StatusBadge status={c.status} />
                              <div>
                                <div className="text-stone-900">
                                  {c.direction === "inbound" ? "Inbound Call" : "Outbound Call"}
                                </div>
                                <div className="text-[11px] text-stone-500 flex items-center gap-1.5">
                                  <Clock className="h-3 w-3" />
                                  <span>{formatDuration(c.duration_seconds || 0)}</span>
                                  <span>•</span>
                                  <span>{formatDate(c.created_at)}</span>
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              asChild
                              className="h-7 text-xs text-stone-500 hover:text-stone-900"
                            >
                              <Link href={`/calls/${c.id}`}>
                                Transcript
                                <ArrowUpRight className="ml-1 h-3 w-3" />
                              </Link>
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Tickets Tab */}
              <TabsContent value="tickets" className="mt-4">
                <Card className="border-stone-200 bg-card">
                  <CardContent className="p-3">
                    {customerTickets.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
                        <TicketIcon className="h-8 w-8 stroke-1 text-stone-400 mb-2" />
                        <p className="text-xs text-stone-500">No support tickets on file.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-stone-200 text-xs">
                        {customerTickets.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between p-2.5 hover:bg-stone-50 rounded"
                          >
                            <div className="flex items-center gap-3">
                              <StatusBadge status={t.status} />
                              <div>
                                <p className="text-stone-900 font-medium">{t.subject}</p>
                                <div className="text-[11px] font-mono text-stone-500 flex items-center gap-1.5">
                                  <span className="capitalize text-stone-600">
                                    {t.priority} priority
                                  </span>
                                  <span>•</span>
                                  <span>{formatDate(t.created_at)}</span>
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              asChild
                              className="h-7 text-xs text-stone-500 hover:text-stone-900"
                            >
                              <Link href={`/tickets/${t.id}`}>
                                Thread
                                <ArrowUpRight className="ml-1 h-3 w-3" />
                              </Link>
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="messages" className="mt-4">
                <Card className="border-stone-200 bg-card">
                  <CardContent className="p-3">
                    {messages.length === 0 ? (
                      <p className="py-10 text-center text-xs text-stone-500">No WhatsApp or chat messages for this customer.</p>
                    ) : (
                      <div className="divide-y divide-stone-200 text-xs">
                        {messages.map((m) => (
                          <div key={m.id} className="p-2.5">
                            <div className="text-[11px] uppercase text-stone-500">{m.channel.replaceAll("_", " ")} · {m.direction}</div>
                            <p className="mt-1 text-stone-800">{m.text || "No text"}</p>
                            <p className="mt-1 text-[11px] text-stone-500">{formatDate(m.created_at)}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="consent" className="mt-4">
                <Card className="border-stone-200 bg-card">
                  <CardContent className="p-3">
                    {consents.length === 0 ? (
                      <p className="py-10 text-center text-xs text-stone-500">No consent record for this customer yet.</p>
                    ) : (
                      <div className="divide-y divide-stone-200 text-xs">
                        {consents.map((row) => (
                          <div key={row.id} className="flex items-center justify-between p-2.5">
                            <div>
                              <div className="text-stone-900">{row.purpose.replaceAll("_", " ")}</div>
                              <div className="text-[11px] text-stone-500">{row.source} · {formatDate(row.granted_at)}</div>
                            </div>
                            <StatusBadge status={row.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}

      {/* Quick Outbound Call Modal */}
      <Dialog open={isCallModalOpen} onOpenChange={setIsCallModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleLaunchCall}>
            <DialogHeader>
              <DialogTitle>
                Call {customer?.name}
              </DialogTitle>
              <DialogDescription className="text-stone-500 text-xs">
                Dispatch an autonomous AI voice call to {customer?.phone}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Caller ID (From Number) *</Label>
                {phoneNumbersQuery.data?.length ? (
                  <select
                    value={fromNumber}
                    onChange={(e) => setFromNumber(e.target.value)}
                    className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none font-mono"
                    required
                  >
                    {phoneNumbersQuery.data.map((pn) => (
                      <option key={pn.id} value={pn.e164_number}>
                        {pn.e164_number}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    placeholder="+18005550199"
                    value={fromNumber}
                    onChange={(e) => setFromNumber(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">AI Agent Engine *</Label>
                {agentsQuery.data?.length ? (
                  <select
                    value={selectedAgentId}
                    onChange={(e) => setSelectedAgentId(e.target.value)}
                    className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none"
                    required
                  >
                    {agentsQuery.data.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name} ({languageLabel(ag.language)})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-amber-500">No active AI agents available.</p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCallModalOpen(false)}
                className="border-stone-200 text-xs text-stone-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createCallMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs"
              >
                {createCallMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  "Initiate Call"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Ticket Modal */}
      <Dialog open={isTicketModalOpen} onOpenChange={setIsTicketModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreateTicket}>
            <DialogHeader>
              <DialogTitle>
                Log Ticket for {customer?.name}
              </DialogTitle>
              <DialogDescription className="text-stone-500 text-xs">
                Create a new support or service escalation.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Subject *</Label>
                <Input
                  placeholder="Ticket subject..."
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Priority Level</Label>
                <select
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value as Parameters<typeof setTicketPriority>[0])}
                  className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none capitalize"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTicketModalOpen(false)}
                className="border-stone-200 text-xs text-stone-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createTicketMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs"
              >
                {createTicketMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Create Ticket"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
