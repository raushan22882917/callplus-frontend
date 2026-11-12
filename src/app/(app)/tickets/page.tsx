"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetTickets,
  apiCreateTicket,
  apiGetCustomers,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { TicketPriority } from "@/lib/types/api";
import { cn, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusDot } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";

const filterSelect = "h-8 rounded-md border border-input bg-card px-2.5 text-[13px] text-stone-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15";
const priorityText: Record<string, string> = { urgent: "font-medium text-red-700", high: "text-amber-700", medium: "text-stone-700", low: "text-stone-500" };

export default function TicketsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const openAssistantDrawer = useAssistantDrawerStore((state) => state.openDrawer);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form states
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [customerId, setCustomerId] = useState("");

  const ticketsQuery = useQuery({
    queryKey: ["tickets", currentTenant?.id],
    queryFn: () => apiGetTickets(100, 0),
    enabled: !!currentTenant?.id,
  });

  const customersQuery = useQuery({
    queryKey: ["customers", currentTenant?.id],
    queryFn: () => apiGetCustomers(100, 0),
    enabled: !!currentTenant?.id,
  });

  const createTicketMutation = useMutation({
    mutationFn: apiCreateTicket,
    onSuccess: (newTicket) => {
      toast.success("Support ticket created successfully", {
        description: `Ticket ID: #${newTicket.id.slice(0, 8)}`,
      });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      setIsCreateOpen(false);
      setSubject("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to create ticket", {
        description: getApiErrorMessage(err, "Please check ticket details."),
      });
    },
  });

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !customerId) {
      toast.error("Please enter a subject and select a customer.");
      return;
    }

    createTicketMutation.mutate({
      subject: subject.trim(),
      customer_id: customerId,
      priority,
    });
  };

  const tickets = ticketsQuery.data || [];

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    const isWhatsAppHandoff =
      t.subject.toLowerCase().includes("whatsapp conversation needs a human agent") ||
      (t.subject.toLowerCase().includes("whatsapp") && t.priority === "urgent");

    const matchesPriority =
      priorityFilter === "all"
        ? true
        : priorityFilter === "whatsapp"
        ? isWhatsAppHandoff
        : t.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const totalTickets = tickets.length;
  const openCount = tickets.filter((t) => t.status === "open").length;
  const urgentCount = tickets.filter((t) => t.priority === "urgent").length;
  const whatsappEscalationCount = tickets.filter(
    (t) =>
      t.subject.toLowerCase().includes("whatsapp conversation needs a human agent") ||
      (t.subject.toLowerCase().includes("whatsapp") && t.priority === "urgent")
  ).length;

  return (
    <div>
      <PageHeader
        title="Tickets"
        count={totalTickets}
        description={`Issues raised by customers or handed over by your agents. ${openCount} open, ${urgentCount} urgent.`}
        askAi="Go through my open tickets and tell me which to handle first, and why."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => ticketsQuery.refetch()}>
              Refresh
            </Button>
            {hasPermission("tickets.manage") && (
              <Button
                size="sm"
                onClick={() => {
                  if (customersQuery.data?.length && !customerId) {
                    setCustomerId(customersQuery.data[0].id);
                  }
                  setIsCreateOpen(true);
                }}
              >
                New ticket
              </Button>
            )}
          </>
        }
      />

      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-stone-400" />
          <Input placeholder="Search by subject or ID" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={filterSelect} aria-label="Status">
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className={filterSelect} aria-label="Priority">
          <option value="all">All priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          {whatsappEscalationCount > 0 && <option value="whatsapp">WhatsApp handoffs ({whatsappEscalationCount})</option>}
        </select>
      </div>

      {ticketsQuery.isLoading ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 animate-pulse border-b border-border bg-stone-50/60 last:border-b-0" />
          ))}
        </div>
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          art="tickets"
          title={tickets.length === 0 ? "No tickets yet" : "No tickets match"}
          description={tickets.length === 0 ? "When an agent hands over a conversation or you log an issue, it shows up here." : "Try clearing the search or a filter."}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTickets.map((ticket) => {
                const handoff =
                  ticket.subject.toLowerCase().includes("whatsapp conversation needs a human agent") ||
                  (ticket.subject.toLowerCase().includes("whatsapp") && ticket.priority === "urgent");
                return (
                  <TableRow key={ticket.id}>
                    <TableCell className="max-w-md">
                      <Link href={`/tickets/${ticket.id}`} className="block hover:underline underline-offset-2">
                        <span className="block truncate text-[13.5px] font-medium">{ticket.subject}</span>
                      </Link>
                      {handoff && <span className="mt-0.5 block text-[12px] text-emerald-700">WhatsApp handoff</span>}
                    </TableCell>
                    <TableCell>
                      <StatusDot status={ticket.status} />
                    </TableCell>
                    <TableCell className={cn("capitalize", priorityText[ticket.priority] ?? "text-stone-600")}>{ticket.priority}</TableCell>
                    <TableCell className="text-stone-600">
                      {ticket.customer_id ? (
                        <Link href={`/customers/${ticket.customer_id}`} className="hover:text-foreground hover:underline underline-offset-2">
                          View customer
                        </Link>
                      ) : (
                        <span className="text-stone-300">–</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-stone-600">{formatDate(ticket.created_at)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-stone-500"
                        onClick={() =>
                          openAssistantDrawer(
                            `Please examine Ticket #${ticket.id.slice(0, 8)} ("${ticket.subject}") for customer ${
                              ticket.customer_id || "unspecified"
                            }. Provide a root-cause summary and recommended next steps.`
                          )
                        }
                        title="Ask AI about this ticket"
                      >
                        Ask AI
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create Ticket Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreateTicket}>
            <DialogHeader>
              <DialogTitle>
                Create Support Ticket
              </DialogTitle>
              <DialogDescription className="text-stone-500 text-xs">
                Log a customer escalation, inquiry, or technician request.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="subject" className="text-xs text-stone-700">
                  Subject *
                </Label>
                <Input
                  id="subject"
                  placeholder="e.g. Account billing discrepancy or voice loop error"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer-select" className="text-xs text-stone-700">
                  Associated Customer *
                </Label>
                {customersQuery.data?.length ? (
                  <select
                    id="customer-select"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
                    required
                  >
                    {customersQuery.data.map((cust) => (
                      <option key={cust.id} value={cust.id}>
                        {cust.name} ({cust.phone || cust.email || "No contact info"})
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    placeholder="Enter Customer UUID"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="priority" className="text-xs text-stone-700">
                  Priority Level *
                </Label>
                <select
                  id="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none uppercase font-mono"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="border-stone-200 text-xs text-stone-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createTicketMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
              >
                {createTicketMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Creating...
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
