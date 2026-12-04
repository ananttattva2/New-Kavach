export const USER_ROLES = [
  "Super Admin",
  "Admin",
  "Auditor",
  "Manager",
  "Compliance Team",
  "Client",
  "Supplier",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_SUMMARIES: Record<UserRole, string> = {
  "Super Admin": "Manage the KAVACH workspace, access controls, and organization settings.",
  Admin: "Coordinate users, clients, assignments, and administrative settings.",
  Auditor: "View assigned engagements and prepare for connected audit workflows.",
  Manager: "Oversee teams, assignments, progress, and review activity.",
  "Compliance Team": "Monitor compliance responsibilities and supporting evidence.",
  Client: "Collaborate securely with your audit team and track requested information.",
  Supplier: "View only the components and supplier details you are associated with.",
};
