import { NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { permissionsForRole } from "@/lib/permissions";
import type { IUser } from "@/models/User";

export async function prepareLoginResponse(user: IUser & { id: string }, remember: boolean) {
  const token = await createSessionToken({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    permissions: permissionsForRole(user.role, user.permissions),
    supplierName: user.supplierName ?? "",
  }, remember);
  const response = NextResponse.json({ ok: true, requiresOtp: false }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });
  return response;
}
