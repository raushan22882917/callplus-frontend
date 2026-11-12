"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetTicket,
  apiUpdateTicket,
  apiGetTicketComments,
  apiCreateTicketComment,
  apiGetCustomer,
  apiGetUsers,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { TicketPriority, TicketStatus } from "@/lib/types/api";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, MessageSquare, Send, User, CheckCircle2, RotateCcw } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { toast } from "sonner";

export default function TicketDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const ticketId = params.id as string;
  const { hasPermission } = useAuthStore();

  const [commentBody, setCommentBody] = useState("");

  const ticketQuery = useQuery({
    queryKey: ["ticket", ticketId],
    queryFn: () => apiGetTicket(ticketId),
    enabled: !!ticketId,
  });

  const commentsQuery = useQuery({
    queryKey: ["ticket-comments", ticketId],
    queryFn: () => apiGetTicketComments(ticketId),
    enabled: !!ticketId,
  });

  const customerQuery = useQuery({
    queryKey: ["customer", ticketQuery.data?.customer_id],
    queryFn: () => apiGetCustomer(ticketQuery.data!.customer_id),
    enabled: !!ticketQuery.data?.customer_id,
  });

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: apiGetUsers,
  });

  const updateTicketMutation = useMutation({
    mutationFn: (data: {
      status?: TicketStatus;
      priority?: TicketPriority;
      assigned_to_user_id?: string | null;
    }) => apiUpdateTicket(ticketId, data),
    onSuccess: (updated) => {
      toast.success("Ticket updated successfully");
      queryClient.setQueryData(["ticket", ticketId], updated);
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to update ticket", {
        description: getApiErrorMessage(err, "You may not have permission to do this."),
      });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: (body: string) => apiCreateTicketComment(ticketId, body),
    onSuccess: () => {
      toast.success("Comment posted");
      setCommentBody("");
      queryClient.invalidateQueries({ queryKey: ["ticket-comments", ticketId] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to post comment", {
        description: getApiErrorMessage(err, "Something went wrong. Please try again."),
      });
    },
  });

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    addCommentMutation.mutate(commentBody.trim());
  };

  const ticket = ticketQuery.data;
  const comments = commentsQuery.data || [];
  const customer = customerQuery.data;
  const users = usersQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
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
                Ticket #{ticketId.slice(0, 8)}
              </h1>
              {ticket && <StatusBadge status={ticket.status} />}
            </div>
            <p className="text-xs text-stone-500">
              {ticket?.subject || "Support Inquiry & Resolution Thread"}
            </p>
          </div>
        </div>

        {ticket && (
          <div className="flex items-center gap-2">
            {ticket.status !== "resolved" && (
              <Button
                size="sm"
                onClick={() => updateTicketMutation.mutate({ status: "resolved" })}
                disabled={updateTicketMutation.isPending}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Resolve Ticket
              </Button>
            )}
            {ticket.status === "resolved" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateTicketMutation.mutate({ status: "open" })}
                disabled={updateTicketMutation.isPending}
                className="border-stone-200 text-xs text-stone-700"
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Reopen
              </Button>
            )}
            {ticket.status !== "closed" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateTicketMutation.mutate({ status: "closed" })}
                disabled={updateTicketMutation.isPending}
                className="border-stone-200 text-xs text-stone-500 hover:text-stone-900 "
              >
                Close Ticket
              </Button>
            )}
          </div>
        )}
      </div>

      {ticket &&
        (ticket.subject.toLowerCase().includes("whatsapp conversation needs a human agent") ||
          ticket.subject.toLowerCase().includes("whatsapp")) && (
          <div className="flex items-center gap-3 p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-800 text-xs">
            <MessageSquare className="h-5 w-5 text-emerald-600 shrink-0" />
            <div className="flex-1">
              <span className="font-semibold font-mono text-[11px] block">
                WhatsApp Agent Transfer Handoff
              </span>
              <p className="text-stone-600 text-[11px] mt-0.5">
                The automated AI agent escalated this conversation because the customer requested a human agent. Please review customer records and prioritize contact.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/20 text-xs h-7 shrink-0"
            >
              <Link href="/whatsapp">Open WhatsApp</Link>
            </Button>
          </div>
        )}

      {ticketQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full bg-stone-200" />
          <Skeleton className="h-96 w-full bg-stone-200" />
        </div>
      ) : !ticket ? (
        <Card className="border-stone-200 bg-card p-8 text-center text-stone-500">
          Ticket not found or access denied.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Metadata Column */}
          <div className="space-y-6 lg:col-span-1">
            {/* Status & Assignment Editor */}
            <Card className="border-stone-200 bg-card">
              <CardHeader className="pb-3 border-b border-stone-200">
                <CardTitle className="text-sm font-semibold text-stone-900">
                  Ticket Controls
                </CardTitle>
                <CardDescription className="text-xs text-stone-500">
                  Manage workflow status and agent assignments
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs pt-4">
                <div className="space-y-1.5">
                  <Label className="text-stone-700 text-xs">Lifecycle Status</Label>
                  <select
                    value={ticket.status}
                    onChange={(e) =>
                      updateTicketMutation.mutate({
                        status: e.target.value as TicketStatus,
                      })
                    }
                    className="w-full h-8 rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none capitalize"
                  >
                    <option value="open">Open</option>
                    <option value="pending">Pending</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-stone-700 text-xs">Priority</Label>
                  <select
                    value={ticket.priority}
                    onChange={(e) =>
                      updateTicketMutation.mutate({
                        priority: e.target.value as TicketPriority,
                      })
                    }
                    className="w-full h-8 rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none capitalize"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-stone-700 text-xs">Assigned Agent</Label>
                  <select
                    value={ticket.assigned_to_user_id || ""}
                    onChange={(e) =>
                      updateTicketMutation.mutate({
                        assigned_to_user_id: e.target.value || null,
                      })
                    }
                    className="w-full h-8 rounded-md border border-stone-200 bg-card px-2.5 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.user_id} value={u.user_id}>
                        {u.full_name || u.email} ({u.role_name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 border-t border-stone-200 text-stone-500 text-[11px] font-mono space-y-1">
                  <div>Created: {formatDate(ticket.created_at)}</div>
                  {ticket.updated_at && (
                    <div>Updated: {formatDate(ticket.updated_at)}</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Customer Details Card */}
            <Card className="border-stone-200 bg-card">
              <CardHeader className="pb-3 border-b border-stone-200">
                <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                  <User className="h-4 w-4 text-emerald-700" />
                  Requester Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs pt-4">
                {customer ? (
                  <>
                    <p className="font-semibold text-stone-900 text-sm">
                      {customer.name}
                    </p>
                    <div className="space-y-1 font-mono text-[11px] text-stone-600">
                      <div>Phone: {customer.phone || "—"}</div>
                      <div>Email: {customer.email || "—"}</div>
                    </div>
                    {customer.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-2">
                        {customer.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-stone-100 border border-stone-200 px-1.5 py-0.5 text-[10px] font-mono text-stone-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="w-full mt-3 border-stone-200 text-xs text-stone-700"
                    >
                      <Link href={`/customers/${customer.id}`}>
                        View Customer Timeline
                      </Link>
                    </Button>
                  </>
                ) : (
                  <p className="text-stone-500 font-mono text-xs">
                    Customer UUID: {ticket.customer_id}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Thread & Comments Column */}
          <div className="lg:col-span-2">
            <Card className="border-stone-200 bg-card h-full flex flex-col">
              <CardHeader className="border-b border-stone-200 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-emerald-700" />
                      Resolution Thread & Internal Notes
                    </CardTitle>
                    <CardDescription className="text-xs text-stone-500">
                      Collaborative activity log between human agents and AI diagnostics
                    </CardDescription>
                  </div>
                  <span className="text-xs font-mono text-stone-500">
                    {comments.length} entries
                  </span>
                </div>
              </CardHeader>

              {/* Comments Feed */}
              <CardContent className="p-4 flex-1 overflow-y-auto space-y-4 max-h-[500px]">
                {commentsQuery.isLoading ? (
                  <div className="space-y-3 py-6">
                    <Skeleton className="h-16 w-full bg-stone-200 rounded-lg" />
                    <Skeleton className="h-16 w-full bg-stone-200 rounded-lg" />
                  </div>
                ) : comments.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
                    <MessageSquare className="h-8 w-8 stroke-1 text-stone-400 mb-2" />
                    <p className="text-sm font-medium text-stone-700">
                      No comments posted yet
                    </p>
                    <p className="text-xs text-stone-500 max-w-xs mt-1">
                      Add the first diagnosis note or reply to update team members.
                    </p>
                  </div>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            U
                          </div>
                          <span className="font-mono text-stone-700 font-medium">
                            Agent #{comment.author_user_id.slice(0, 8)}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-stone-500">
                          {formatDate(comment.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-stone-800 leading-relaxed whitespace-pre-wrap pl-7">
                        {comment.body}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>

              {/* Reply Box */}
              <div className="border-t border-stone-200 p-3 bg-stone-50/50">
                <form onSubmit={handlePostComment} className="flex gap-2">
                  <Input
                    placeholder="Write an internal note or agent response..."
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    className="text-xs"
                  />
                  <Button
                    type="submit"
                    disabled={addCommentMutation.isPending || !commentBody.trim()}
                    className="bg-primary hover:bg-primary/85 text-white text-xs shrink-0"
                  >
                    {addCommentMutation.isPending ? (
                      <Spinner className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <Send className="mr-1.5 h-3.5 w-3.5" />
                        Reply
                      </>
                    )}
                  </Button>
                </form>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
