"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetUsers,
  apiInviteUser,
  apiUpdateUser,
  apiListPlatformAdmins,
  apiGrantPlatformAdmin,
  apiRevokePlatformAdmin,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { TeamMember } from "@/lib/types/api";
import { ROLE_HINTS, apiListRoles, roleLabel } from "@/lib/api/roles";
import { RolesPanel } from "@/components/team/roles-panel";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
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
import { UserPlus, RefreshCw, Shield, Copy, Check, CheckCircle2, Key, Crown, X } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { PageTitle } from "@/components/app/page-header"

export default function TeamPage() {
  const queryClient = useQueryClient();
  const { currentTenant, currentUser, hasPermission } = useAuthStore();
  const openAssistantDrawer = useAssistantDrawerStore((state) => state.openDrawer);
  const isPlatformAdmin = !!currentUser?.is_platform_admin;

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [grantEmail, setGrantEmail] = useState("");
  const [copiedPass, setCopiedPass] = useState(false);
  const [inviteResult, setInviteResult] = useState<{
    email: string;
    temporary_password: string | null;
  } | null>(null);

  // Invite form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [roleName, setRoleName] = useState<string>("AGENT");

  // Edit member state
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [editRole, setEditRole] = useState<string>("AGENT");
  const [editStatus, setEditStatus] = useState<"active" | "disabled" | "invited">("active");

  const usersQuery = useQuery({
    queryKey: ["users", currentTenant?.id],
    queryFn: apiGetUsers,
    enabled: !!currentTenant?.id,
  });

  // The real role names (built-in and custom). Sending anything else is rejected as "Unknown role".
  const rolesQuery = useQuery({
    queryKey: ["roles"],
    queryFn: apiListRoles,
    enabled: !!currentTenant?.id,
  });
  const roleOptions = (rolesQuery.data ?? []).map((r) => ({
    value: r.name,
    label: `${roleLabel(r.name)} (${ROLE_HINTS[r.name] ?? "Custom role"})`,
  }));

  const inviteMutation = useMutation({
    mutationFn: apiInviteUser,
    onSuccess: (res) => {
      toast.success("Invitation created successfully");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setInviteResult({
        email: res.email,
        temporary_password: res.temporary_password,
      });
      setFullName("");
      setEmail("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Invitation failed", {
        description: getApiErrorMessage(err, "Could not invite user."),
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      membershipId,
      data,
    }: {
      membershipId: string;
      data: { role_name?: string; status?: "active" | "disabled" | "invited" };
    }) => apiUpdateUser(membershipId, data),
    onSuccess: () => {
      toast.success("Team member updated");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setEditingMember(null);
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Update failed", {
        description: getApiErrorMessage(err, "Cannot modify member."),
      });
    },
  });

  const platformAdminsQuery = useQuery({
    queryKey: ["platform-admins"],
    queryFn: apiListPlatformAdmins,
    enabled: isPlatformAdmin,
  });

  const grantAdminMutation = useMutation({
    mutationFn: apiGrantPlatformAdmin,
    onSuccess: () => {
      toast.success("Platform admin access granted");
      queryClient.invalidateQueries({ queryKey: ["platform-admins"] });
      setGrantEmail("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to grant access", {
        description: getApiErrorMessage(err, "That account may not exist yet."),
      });
    },
  });

  const revokeAdminMutation = useMutation({
    mutationFn: apiRevokePlatformAdmin,
    onSuccess: () => {
      toast.success("Platform admin access revoked");
      queryClient.invalidateQueries({ queryKey: ["platform-admins"] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to revoke access", {
        description: getApiErrorMessage(err, "This may be the last remaining admin."),
      });
    },
  });

  const handleGrantAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail.trim()) return;
    grantAdminMutation.mutate(grantEmail.trim());
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    inviteMutation.mutate({
      email: email.trim(),
      full_name: fullName.trim() || email.split("@")[0],
      role_name: roleName,
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    updateMutation.mutate({
      membershipId: editingMember.membership_id,
      data: {
        role_name: editRole,
        status: editStatus,
      },
    });
  };

  const handleCopyPassword = (pass: string) => {
    navigator.clipboard.writeText(pass);
    setCopiedPass(true);
    toast.success("Temporary password copied");
    setTimeout(() => setCopiedPass(false), 2000);
  };

  const members = usersQuery.data || [];
  const platformAdmins = platformAdminsQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Team" count={`${members.length} members`} description="Who can sign in, and what each person can do." />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              openAssistantDrawer(
                "Explain our role-based access control (Admin, Manager, Agent, Billing Admin) and suggest best practices for team segregation."
              )
            }
          >Ask AI</Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => usersQuery.refetch()}
            className="border-stone-200 bg-card hover:bg-stone-100 text-stone-700 text-xs transition-colors"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5 text-stone-500" />
            Refresh
          </Button>
          {hasPermission("users.manage") && (
            <Button
              size="sm"
              onClick={() => {
                setInviteResult(null);
                setIsInviteOpen(true);
              }}
              className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
            >
              <UserPlus className="mr-1.5 h-3.5 w-3.5" />
              Invite Member
            </Button>
          )}
        </div>
      </div>

      {/* Team Members Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {usersQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
            <Spinner className="h-5 w-5 animate-spin text-stone-600" />
            <span className="text-xs">Loading staff roster...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-stone-50/70 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium text-[11px] ">Member</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Assigned Role</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Status</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Enrolled</th>
                  <th className="px-4 py-3 font-medium text-[11px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {members.map((member) => (
                  <tr
                    key={member.membership_id}
                    className="hover:bg-stone-50/80 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-100 text-[11px] font-semibold text-stone-700 border border-stone-200">
                          {member.full_name?.charAt(0).toUpperCase() || "U"}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-stone-900 text-xs">
                              {member.full_name || "Team Member"}
                            </span>
                            {member.user_id === currentUser?.user_id && (
                              <span className="rounded-full bg-stone-100 border border-stone-200 px-1.5 py-0.2 text-[9px] font-medium text-stone-700">
                                You
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-stone-400">
                            {member.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] uppercase font-semibold text-stone-700 border border-stone-200">
                        <Shield className="h-3 w-3 text-stone-500" />
                        {member.role_name}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={member.status} />
                    </td>
                    <td className="px-4 py-3.5 text-stone-500 text-[11px]">
                      {formatDate(member.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {hasPermission("users.manage") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingMember(member);
                            setEditRole(member.role_name);
                            setEditStatus(member.status);
                          }}
                          className="h-7 px-2.5 text-xs text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-md font-medium"
                        >
                          Configure
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RolesPanel canManage={hasPermission("users.manage")} />

      {/* Platform Admins (cross-tenant, visible only to existing platform admins) */}
      {isPlatformAdmin && (
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="border-b border-border p-4">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-amber-500" />
              <h3 className="text-sm font-semibold text-stone-900">
                Platform Admins
              </h3>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Full access across every tenant and every permission-gated endpoint — not scoped to
              this organization. Grant this only to people who operate the platform itself.
            </p>
          </div>

          <div className="p-4 border-b border-border">
            <form onSubmit={handleGrantAdmin} className="flex items-end gap-2">
              <div className="space-y-1.5 flex-1">
                <Label className="text-xs text-stone-700">
                  Grant by email
                </Label>
                <Input
                  type="email"
                  placeholder="person@company.com"
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-stone-500">
                  The account must already exist (they need to sign up first).
                </p>
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={grantAdminMutation.isPending || !grantEmail.trim()}
                className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
              >
                {grantAdminMutation.isPending ? (
                  <Spinner className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "Grant"
                )}
              </Button>
            </form>
          </div>

          {platformAdminsQuery.isLoading ? (
            <div className="flex items-center justify-center py-10 text-stone-500 gap-2">
              <Spinner className="h-5 w-5 animate-spin text-stone-600" />
              <span className="text-xs">Loading platform admins...</span>
            </div>
          ) : (
            <div className="divide-y divide-stone-200/60">
              {platformAdmins.map((admin) => (
                <div key={admin.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-xs font-medium text-stone-900">
                      {admin.full_name || admin.email}
                      {admin.id === currentUser?.user_id && (
                        <span className="ml-2 rounded-full bg-stone-100 border border-stone-200 px-1.5 py-0.2 text-[9px] font-medium text-stone-700">
                          You
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-stone-400 font-mono">{admin.email}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => revokeAdminMutation.mutate(admin.id)}
                    disabled={revokeAdminMutation.isPending}
                    className="h-7 px-2.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md font-medium"
                  >
                    <X className="mr-1 h-3 w-3" />
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Invite Member Modal */}
      <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
        <DialogContent className="sm:max-w-md">
          {inviteResult ? (
            <div className="space-y-4 py-2">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  Invitation Issued Successfully
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {inviteResult.email} has been granted access.
                </DialogDescription>
              </DialogHeader>

              {inviteResult.temporary_password && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                      <Key className="h-3.5 w-3.5" />
                      Temporary Password
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyPassword(inviteResult.temporary_password!)}
                      className="h-6 px-2 text-xs text-emerald-700 hover:text-emerald-800 hover:bg-emerald-100"
                    >
                      {copiedPass ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                  <p className="font-mono text-xs bg-card p-2 rounded border border-stone-200 text-stone-900 break-all select-all">
                    {inviteResult.temporary_password}
                  </p>
                  <p className="text-[10px] text-stone-500">
                    Share this one-time login secret with the team member.
                  </p>
                </div>
              )}

              <DialogFooter>
                <Button
                  onClick={() => {
                    setIsInviteOpen(false);
                    setInviteResult(null);
                  }}
                  className="bg-primary hover:bg-primary/85 text-white text-xs shadow-sm shadow-black/10"
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleInvite}>
              <DialogHeader>
                <DialogTitle>
                  Invite Team Member
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Assign an operational role and email invitation to staff.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Full Name</Label>
                  <Input
                    placeholder="e.g. Maya Lin"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Work Email *</Label>
                  <Input
                    type="email"
                    placeholder="maya@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Role & Permissions *</Label>
                  <select
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-emerald-600 focus:outline-none"
                  >
                    {roleOptions
                      .filter((o) => o.value !== "OWNER")
                      .map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsInviteOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={inviteMutation.isPending}
                  className="bg-primary hover:bg-primary/85 text-white text-xs"
                >
                  {inviteMutation.isPending ? (
                    <>
                      <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Inviting...
                    </>
                  ) : (
                    "Send Invitation"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Role Modal */}
      <Dialog open={!!editingMember} onOpenChange={(open) => !open && setEditingMember(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleUpdate}>
            <DialogHeader>
              <DialogTitle>
                Configure {editingMember?.full_name || editingMember?.email}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Modify role permissions or revoke platform access.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Role Designation</Label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
                >
                  {roleOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Account Status</Label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as Parameters<typeof setEditStatus>[0])}
                  className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none capitalize font-mono"
                >
                  <option value="active">Active (Access enabled)</option>
                  <option value="disabled">Disabled (Revoked access)</option>
                  <option value="invited">Invited</option>
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingMember(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs"
              >
                {updateMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Member"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
