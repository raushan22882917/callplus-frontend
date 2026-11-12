"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetCustomers,
  apiCreateCustomer,
  apiDeleteCustomer,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default function CustomersPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const openAssistantDrawer = useAssistantDrawerStore((state) => state.openDrawer);

  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [tagsInput, setTagsInput] = useState("");

  const customersQuery = useQuery({
    queryKey: ["customers", currentTenant?.id],
    queryFn: () => apiGetCustomers(100, 0),
    enabled: !!currentTenant?.id,
  });

  const createCustomerMutation = useMutation({
    mutationFn: apiCreateCustomer,
    onSuccess: (newCust) => {
      toast.success("Customer added to directory", {
        description: `${newCust.name} (${newCust.phone || newCust.email || "No direct handle"})`,
      });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setIsCreateOpen(false);
      setName("");
      setPhone("");
      setEmail("");
      setTagsInput("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to add customer", {
        description: getApiErrorMessage(err, "Please check provided fields."),
      });
    },
  });

  const deleteCustomerMutation = useMutation({
    mutationFn: apiDeleteCustomer,
    onSuccess: () => {
      toast.success("Customer removed from directory");
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to delete customer", {
        description: getApiErrorMessage(err, "You can't do this right now."),
      });
    },
  });

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Customer name is required.");
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    createCustomerMutation.mutate({
      name: name.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      tags,
    });
  };

  const customers = customersQuery.data || [];

  const filteredCustomers = customers.filter((c) => {
    const q = searchTerm.toLowerCase();
    const matchesName = c.name.toLowerCase().includes(q);
    const matchesPhone = c.phone?.toLowerCase().includes(q);
    const matchesEmail = c.email?.toLowerCase().includes(q);
    const matchesTag = c.tags?.some((t) => t.toLowerCase().includes(q));

    return matchesName || matchesPhone || matchesEmail || matchesTag;
  });

  const totalContacts = customers.length;

  return (
    <div>
      <PageHeader
        title="Customers"
        count={totalContacts}
        description="Everyone who has called, messaged or been added, with their history in one place."
        askAi="Look at my customer list. Who should I follow up with today, and why?"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => customersQuery.refetch()}>
              Refresh
            </Button>
            {hasPermission("customers.manage") && (
              <Button size="sm" onClick={() => setIsCreateOpen(true)}>
                Add customer
              </Button>
            )}
          </>
        }
      />

      <div className="relative mb-3 max-w-md">
        <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-stone-400" />
        <Input placeholder="Search by name, phone, email or #tag" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8" />
      </div>

      {customersQuery.isLoading ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 animate-pulse border-b border-border bg-stone-50/60 last:border-b-0" />
          ))}
        </div>
      ) : filteredCustomers.length === 0 ? (
        <EmptyState
          art="customers"
          title={customers.length === 0 ? "No customers yet" : "No customers match"}
          description={customers.length === 0 ? "They appear here when someone calls or messages you, or you can add one yourself." : "Try a different name, number or tag."}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <Link href={`/customers/${customer.id}`} className="text-[13.5px] font-medium hover:underline underline-offset-2">
                      {customer.name}
                    </Link>
                  </TableCell>
                  <TableCell className="tabular-nums text-stone-600">{customer.phone || <span className="text-stone-300">–</span>}</TableCell>
                  <TableCell className="text-stone-600">{customer.email || <span className="text-stone-300">–</span>}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {customer.tags?.length ? (
                        customer.tags.map((t) => (
                          <span key={t} className="rounded border border-border bg-stone-50 px-1.5 py-px text-[12px] text-stone-600">
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className="text-stone-300">–</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-stone-600">{formatDate(customer.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-stone-500"
                        onClick={() =>
                          openAssistantDrawer(
                            `Show a profile snapshot and recent activities for customer ${customer.name} (Phone: ${customer.phone || "N/A"}, Email: ${customer.email || "N/A"}).`
                          )
                        }
                        title="Ask AI about this customer"
                      >
                        Ask AI
                      </Button>
                      {hasPermission("customers.manage") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-stone-400 hover:text-red-700"
                          onClick={() => {
                            if (confirm(`Remove ${customer.name} from your customers?`)) {
                              deleteCustomerMutation.mutate(customer.id);
                            }
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Add Customer Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreateCustomer}>
            <DialogHeader>
              <DialogTitle>
                Add Customer Contact
              </DialogTitle>
              <DialogDescription className="text-xs">
                Register a customer record with phone, email, and categorization tags.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="cust-name" className="text-xs text-stone-700">
                  Full Name *
                </Label>
                <Input
                  id="cust-name"
                  placeholder="e.g. Eleanor Vance"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-phone" className="text-xs text-stone-700">
                  Phone number (with country code)
                </Label>
                <Input
                  id="cust-phone"
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-email" className="text-xs text-stone-700">
                  Email Address
                </Label>
                <Input
                  id="cust-email"
                  type="email"
                  placeholder="eleanor@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-tags" className="text-xs text-stone-700">
                  Tags (comma-separated)
                </Label>
                <Input
                  id="cust-tags"
                  placeholder="vip, enterprise, high-value"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="font-mono text-xs"
                />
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
                disabled={createCustomerMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
              >
                {createCustomerMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Save Customer"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
