import { apiClient } from "@/lib/api/client"

export interface Role {
  id: string
  name: string
  /** Built-in roles cannot be edited or deleted. */
  is_system: boolean
  permission_codes: string[]
}

export interface Permission {
  code: string
  description: string | null
}

export const apiListRoles = async (): Promise<Role[]> => (await apiClient.get<Role[]>("/roles")).data

export const apiListPermissions = async (): Promise<Permission[]> =>
  (await apiClient.get<Permission[]>("/permissions")).data

export const apiCreateRole = async (data: { name: string; permission_codes: string[] }): Promise<Role> =>
  (await apiClient.post<Role>("/roles", data)).data

export const apiUpdateRole = async (
  id: string,
  data: { name?: string; permission_codes?: string[] },
): Promise<Role> => (await apiClient.patch<Role>(`/roles/${id}`, data)).data

export const apiDeleteRole = async (id: string): Promise<void> => {
  await apiClient.delete(`/roles/${id}`)
}

/** Plain-language hint for each built-in role; custom roles say so. */
export const ROLE_HINTS: Record<string, string> = {
  OWNER: "Universal control of the workspace",
  ADMIN: "Full workspace administration",
  MANAGER: "Campaigns, agents and logs",
  SUPERVISOR: "Escalations and quality",
  AGENT: "Handle calls and tickets",
  ANALYST: "Read-only metrics",
  BILLING: "Invoices and subscriptions",
}

export function roleLabel(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
}

/** "calls.read" belongs to the "calls" group. */
export function permissionGroup(code: string): string {
  return code.split(".")[0] ?? code
}

export function permissionAction(code: string): string {
  return code.split(".").slice(1).join(".") || code
}
