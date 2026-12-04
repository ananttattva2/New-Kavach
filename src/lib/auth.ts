import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { NAVIGATION_ITEMS } from "@/config/navigation";
import { USER_ROLES, type UserRole } from "@/lib/roles";
import {
  hasPermission,
  normalizePermissions,
  permissionsForRole,
  type PermissionId,
} from "@/lib/permissions";

export const SESSION_COOKIE = "kavach_session";

export interface SessionPayload extends JWTPayload {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: PermissionId[];
  supplierName?: string;
}

function getSessionKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be configured with at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(
  payload: Omit<SessionPayload, "iat" | "exp">,
  remember: boolean,
) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(remember ? "30d" : "12h")
    .sign(getSessionKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionKey(), { algorithms: ["HS256"] });
    if (typeof payload.role !== "string" || !USER_ROLES.includes(payload.role as UserRole)) return null;
    return {
      ...payload,
      role: payload.role as UserRole,
      permissions: Array.isArray(payload.permissions)
        ? normalizePermissions(payload.permissions)
        : permissionsForRole(payload.role as UserRole),
    } as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requirePermission(permission: PermissionId) {
  const session = await requireSession();
  if (!hasPermission(session.permissions, permission)) redirect("/dashboard");
  return session;
}

export async function requireNavigationAccess(pathname: string) {
  const session = await requireSession();
  const parent = NAVIGATION_ITEMS.find(
    (item) => item.href === pathname || item.children?.some((child) => child.href === pathname),
  );
  const child = parent?.children?.find((item) => item.href === pathname);
  const available = parent?.available && (parent.href === pathname || child?.available);
  const allowedRoles = child?.allowedRoles ?? parent?.allowedRoles;
  const requiredPermission = child?.requiredPermission ?? parent?.requiredPermission;

  if (
    !available
    || !allowedRoles?.includes(session.role)
    || (requiredPermission && !hasPermission(session.permissions, requiredPermission))
  ) redirect("/dashboard");
  return session;
}
