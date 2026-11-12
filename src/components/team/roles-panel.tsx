"use client"

import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { KeyRound, Lock, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"
import {
  ROLE_HINTS,
  apiCreateRole,
  apiDeleteRole,
  apiListPermissions,
  apiListRoles,
  apiUpdateRole,
  permissionAction,
  permissionGroup,
  roleLabel,
  type Role,
} from "@/lib/api/roles"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type Editing = { mode: "new" } | { mode: "edit" | "view"; role: Role }

/** Roles and what each one can do. Built-in roles are read-only; custom roles are yours to shape. */
export function RolesPanel({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient()
  const roles = useQuery({ queryKey: ["roles"], queryFn: apiListRoles })
  const [editing, setEditing] = useState<Editing | null>(null)
  const [deleting, setDeleting] = useState<Role | null>(null)

  const remove = useMutation({
    mutationFn: (id: string) => apiDeleteRole(id),
    onSuccess: () => {
      toast.success("Role deleted")
      queryClient.invalidateQueries({ queryKey: ["roles"] })
      setDeleting(null)
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not delete the role", { description: getApiErrorMessage(err, "Please try again.") })
      setDeleting(null)
    },
  })

  const list = roles.data ?? []

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card" aria-labelledby="roles-heading">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-stone-500" strokeWidth={1.8} />
            <h2 id="roles-heading" className="text-sm font-semibold text-stone-900">
              Roles and permissions
            </h2>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Built-in roles cover most teams. Create a custom role when someone needs something in between.
          </p>
        </div>
        {canManage && (
          <Button size="sm" variant="outline" onClick={() => setEditing({ mode: "new" })} className="text-xs">
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            New role
          </Button>
        )}
      </div>

      {roles.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-xs text-stone-500">
          <Spinner className="h-4 w-4 animate-spin" /> Loading roles...
        </div>
      ) : roles.isError ? (
        <p role="alert" className="p-4 text-xs text-destructive">
          {getApiErrorMessage(roles.error, "Could not load roles.")}
        </p>
      ) : (
        <ul className="divide-y divide-stone-200/60">
          {list.map((role) => (
            <li key={role.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-stone-900">{roleLabel(role.name)}</span>
                  <span
                    className={
                      role.is_system
                        ? "inline-flex items-center gap-1 rounded-full border border-border bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600"
                        : "inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary"
                    }
                  >
                    {role.is_system && <Lock className="h-2.5 w-2.5" />}
                    {role.is_system ? "Built in" : "Custom"}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  {ROLE_HINTS[role.name] ?? "Custom role"} · {role.permission_codes.length} permission
                  {role.permission_codes.length === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs text-stone-600"
                  onClick={() => setEditing({ mode: role.is_system || !canManage ? "view" : "edit", role })}
                >
                  {role.is_system || !canManage ? "View" : (
                    <>
                      <Pencil className="mr-1 h-3 w-3" /> Edit
                    </>
                  )}
                </Button>
                {canManage && !role.is_system && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-stone-500 hover:text-destructive"
                    aria-label={`Delete ${role.name}`}
                    onClick={() => setDeleting(role)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <RoleEditor key={editing.mode === "new" ? "new" : editing.role.id} editing={editing} onClose={() => setEditing(null)} />}

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && !remove.isPending && setDeleting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete {deleting ? roleLabel(deleting.name) : "role"}?</DialogTitle>
            <DialogDescription>
              This cannot be undone. A role that is still assigned to team members cannot be deleted, so reassign them first.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={remove.isPending} onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => deleting && remove.mutate(deleting.id)}
            >
              {remove.isPending ? "Deleting..." : "Delete role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function RoleEditor({ editing, onClose }: { editing: Editing; onClose: () => void }) {
  const queryClient = useQueryClient()
  const readOnly = editing.mode === "view"
  const existing = editing.mode === "new" ? null : editing.role
  const [name, setName] = useState(existing?.name ?? "")
  const [selected, setSelected] = useState<Set<string>>(new Set(existing?.permission_codes ?? []))

  const permissions = useQuery({ queryKey: ["permissions"], queryFn: apiListPermissions })

  const groups = useMemo(() => {
    const map = new Map<string, { code: string; description: string | null }[]>()
    for (const p of permissions.data ?? []) {
      const g = permissionGroup(p.code)
      map.set(g, [...(map.get(g) ?? []), p])
    }
    return [...map.entries()]
  }, [permissions.data])

  const save = useMutation({
    mutationFn: () => {
      const permission_codes = [...selected].sort()
      return existing
        ? apiUpdateRole(existing.id, { name: name.trim(), permission_codes })
        : apiCreateRole({ name: name.trim(), permission_codes })
    },
    onSuccess: () => {
      toast.success(existing ? "Role updated" : "Role created")
      queryClient.invalidateQueries({ queryKey: ["roles"] })
      onClose()
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not save the role", { description: getApiErrorMessage(err, "Please check the details and try again.") })
    },
  })

  const toggle = (code: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(code)
      else next.delete(code)
      return next
    })

  const canSave = name.trim().length >= 2 && !save.isPending

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            if (canSave && !readOnly) save.mutate()
          }}
        >
          <DialogHeader className="px-6 pb-3 pt-6">
            <DialogTitle>
              {readOnly ? `${roleLabel(existing?.name ?? "")} permissions` : existing ? "Edit role" : "New role"}
            </DialogTitle>
            <DialogDescription>
              {readOnly
                ? existing?.is_system
                  ? "Built-in roles are fixed. Create a custom role to change what someone can do."
                  : "You can view this role but not change it."
                : "Pick what people with this role are allowed to do."}
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-4">
            {!readOnly && (
              <div className="space-y-1.5">
                <Label htmlFor="role-name">Role name</Label>
                <Input
                  id="role-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Night shift lead"
                  maxLength={50}
                  autoFocus
                />
              </div>
            )}

            {permissions.isLoading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-stone-500">
                <Spinner className="h-4 w-4 animate-spin" /> Loading permissions...
              </div>
            ) : permissions.isError ? (
              <p role="alert" className="text-xs text-destructive">
                {getApiErrorMessage(permissions.error, "Could not load permissions.")}
              </p>
            ) : (
              <div className="space-y-3">
                {groups.map(([group, items]) => (
                  <fieldset key={group} className="rounded-lg border border-border p-3">
                    <legend className="px-1 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                      {group.replace(/_/g, " ")}
                    </legend>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {items.map((p) => {
                        const checked = selected.has(p.code)
                        return (
                          <label
                            key={p.code}
                            title={p.description ?? p.code}
                            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs ${readOnly ? "" : "cursor-pointer hover:bg-foreground/[0.04]"} ${checked ? "text-foreground" : "text-stone-500"}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={readOnly}
                              onChange={(e) => toggle(p.code, e.target.checked)}
                              className="h-3.5 w-3.5 shrink-0 accent-[var(--primary,#2563eb)]"
                            />
                            <span className="truncate">{permissionAction(p.code).replace(/[._]/g, " ")}</span>
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-border px-6 py-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {readOnly ? "Close" : "Cancel"}
            </Button>
            {!readOnly && (
              <Button type="submit" disabled={!canSave}>
                {save.isPending ? "Saving..." : existing ? "Save role" : "Create role"}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
