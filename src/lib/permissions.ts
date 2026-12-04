import type { UserRole } from "@/lib/roles";

export const PERMISSION_IDS = [
  "dashboard.view",
  "clients.view",
  "clients.manage",
  "audits.view",
  "audits.manage",
  "users.manage",
] as const;

export type PermissionId = (typeof PERMISSION_IDS)[number];

export const PERMISSION_DETAILS: Record<PermissionId, { label: string; description: string; group: string }> = {
  "dashboard.view": {
    label: "View dashboard",
    description: "Open the KAVACH dashboard and module overview.",
    group: "Workspace",
  },
  "clients.view": {
    label: "View clients",
    description: "View the Plastic Waste client portfolio and registration records.",
    group: "Client management",
  },
  "clients.manage": {
    label: "Manage clients",
    description: "Create and update client registrations and supporting documents.",
    group: "Client management",
  },
  "audits.view": {
    label: "View audits",
    description: "Open audit records and review submitted compliance details.",
    group: "Audit workspace",
  },
  "audits.manage": {
    label: "Manage audits",
    description: "Update audit, finished goods, component, supplier, and PCR details.",
    group: "Audit workspace",
  },
  "users.manage": {
    label: "Manage users",
    description: "Invite users and assign roles and permissions.",
    group: "Administration",
  },
};

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, readonly PermissionId[]> = {
  "Super Admin": PERMISSION_IDS,
  Admin: PERMISSION_IDS,
  Auditor: ["dashboard.view", "clients.view", "audits.view", "audits.manage"],
  Manager: ["dashboard.view", "clients.view", "clients.manage", "audits.view", "audits.manage"],
  "Compliance Team": ["dashboard.view", "clients.view", "audits.view", "audits.manage"],
  Client: ["dashboard.view", "clients.view", "clients.manage", "audits.view"],
  Supplier: ["dashboard.view", "audits.view"],
};

export function isPermissionId(value: unknown): value is PermissionId {
  return typeof value === "string" && PERMISSION_IDS.includes(value as PermissionId);
}

export function normalizePermissions(values: readonly unknown[]): PermissionId[] {
  const selected = new Set(values.filter(isPermissionId));
  selected.add("dashboard.view");
  if (selected.has("clients.manage")) selected.add("clients.view");
  if (selected.has("audits.manage")) selected.add("audits.view");
  return PERMISSION_IDS.filter((permission) => selected.has(permission));
}

export function permissionsForRole(role: UserRole, selected?: readonly unknown[]) {
  return normalizePermissions(selected ?? ROLE_DEFAULT_PERMISSIONS[role]);
}

export function hasPermission(
  permissions: readonly PermissionId[] | undefined,
  permission: PermissionId,
) {
  return Boolean(permissions?.includes(permission));
}

export function canManageUsers(role: UserRole, permissions: readonly PermissionId[] | undefined) {
  return (role === "Super Admin" || role === "Admin") && hasPermission(permissions, "users.manage");
}

export function canAssignRole(actorRole: UserRole, targetRole: UserRole) {
  return actorRole === "Super Admin" || (targetRole !== "Super Admin" && targetRole !== "Admin");
}

export function canAssignPermission(
  actorRole: UserRole,
  actorPermissions: readonly PermissionId[],
  permission: PermissionId,
) {
  return actorRole === "Super Admin"
    || (permission !== "users.manage" && actorPermissions.includes(permission));
}

export function canViewAllClients(role: UserRole) {
  return role === "Super Admin" || role === "Admin";
}

export function clientVisibilityFilter(role: UserRole, sub: string) {
  return canViewAllClients(role) ? {} : { createdBy: sub };
}

export function canEditUrepTargets(role: UserRole, permissions: readonly PermissionId[]) {
  return role !== "Manager" && role !== "Supplier" && hasPermission(permissions, "audits.manage");
}
