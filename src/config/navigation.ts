import { USER_ROLES, type UserRole } from "@/lib/roles";
import type { PermissionId } from "@/lib/permissions";

export type NavigationIcon = "dashboard" | "clients" | "audit" | "connect" | "administration";

export interface NavigationChild {
  label: string;
  href?: `/dashboard${string}`;
  available: boolean;
  allowedRoles: readonly UserRole[];
  requiredPermission?: PermissionId;
}

export interface NavigationItem {
  label: string;
  icon: NavigationIcon;
  href?: `/dashboard${string}`;
  available: boolean;
  allowedRoles: readonly UserRole[];
  requiredPermission?: PermissionId;
  children?: readonly NavigationChild[];
}

const ALL_ROLES = USER_ROLES;
const INTERNAL_ROLES: readonly UserRole[] = ["Super Admin", "Admin", "Auditor", "Manager", "Compliance Team"];
const ADMIN_ROLES: readonly UserRole[] = ["Super Admin", "Admin"];
const NON_SUPPLIER_ROLES: readonly UserRole[] = USER_ROLES.filter((role) => role !== "Supplier");

export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { label: "Dashboard", icon: "dashboard", href: "/dashboard", available: true, allowedRoles: NON_SUPPLIER_ROLES, requiredPermission: "dashboard.view" },
  { label: "All Client", icon: "clients", available: false, allowedRoles: INTERNAL_ROLES, requiredPermission: "clients.view" },
  {
    label: "Audit",
    icon: "audit",
    available: true,
    allowedRoles: ALL_ROLES,
    children: [
      { label: "Plastic Waste", href: "/dashboard/plastic-waste", available: true, allowedRoles: ALL_ROLES, requiredPermission: "audits.view" },
      { label: "E-Waste", available: false, allowedRoles: ALL_ROLES },
    ],
  },
  { label: "Client Connect", icon: "connect", href: "/dashboard/client-connect", available: true, allowedRoles: NON_SUPPLIER_ROLES, requiredPermission: "clients.view" },
  {
    label: "Administration",
    icon: "administration",
    available: true,
    allowedRoles: ADMIN_ROLES,
    requiredPermission: "users.manage",
    children: [
      { label: "User management", href: "/dashboard/admin/users", available: true, allowedRoles: ADMIN_ROLES, requiredPermission: "users.manage" },
      { label: "Roles & permissions", href: "/dashboard/admin/roles", available: true, allowedRoles: ADMIN_ROLES, requiredPermission: "users.manage" },
    ],
  },
] as const;
