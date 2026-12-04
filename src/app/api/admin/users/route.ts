import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { canAssignPermission, canAssignRole, canManageUsers, permissionsForRole, PERMISSION_IDS } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";
import { createUserInviteSchema, createUserSchema } from "@/lib/validation";
import { sendUserInviteEmail } from "@/lib/mail";
import User from "@/models/User";
import UserInvite from "@/models/UserInvite";

function forbiddenResponse() {
  return NextResponse.json({ error: "You do not have permission to manage users." }, { status: 403 });
}

function getAppBaseUrl(request: Request) {
  const configuredUrl = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) {
    const url = new URL(configuredUrl);
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      throw new Error("APP_URL must use HTTPS in production.");
    }
    return url.origin;
  }

  if (process.env.NODE_ENV !== "production") return new URL(request.url).origin;
  throw new Error("APP_URL must be configured before sending invitations.");
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to manage users." }, { status: 401 });
  if (!canManageUsers(session.role, session.permissions)) return forbiddenResponse();

  try {
    await connectToDatabase();
    const [users, invites] = await Promise.all([
      User.find({})
        .select("name email role permissions supplierName isActive lastLoginAt createdAt")
        .sort({ createdAt: -1 })
        .limit(500)
        .lean(),
      UserInvite.find({ acceptedAt: null })
        .select("name email role permissions supplierName expiresAt createdAt")
        .sort({ createdAt: -1 })
        .limit(500)
        .lean(),
    ]);

    return NextResponse.json({
      users: users.map((user) => ({
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: permissionsForRole(user.role, user.permissions),
        supplierName: user.supplierName ?? "",
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
      })),
      invitations: invites.map((invite) => ({
        id: String(invite._id),
        name: invite.name,
        email: invite.email,
        role: invite.role,
        permissions: invite.permissions,
        supplierName: invite.supplierName ?? "",
        expiresAt: invite.expiresAt.toISOString(),
        createdAt: invite.createdAt.toISOString(),
        expired: invite.expiresAt.getTime() <= Date.now(),
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("User management list failed:", error);
    return NextResponse.json({ error: "We could not load users right now." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to manage users." }, { status: 401 });
  if (!canManageUsers(session.role, session.permissions)) return forbiddenResponse();

  const body = await request.json().catch(() => null);
  const direct = body?.mode === "create";
  const parsed = direct ? createUserSchema.safeParse(body) : createUserInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the user details and try again." },
      { status: 400 },
    );
  }

  if (!canAssignRole(session.role, parsed.data.role)) {
    return NextResponse.json({ error: "Only a Super Admin can assign the Admin or Super Admin role." }, { status: 403 });
  }

  const permissions = parsed.data.role === "Super Admin"
    ? [...PERMISSION_IDS]
    : permissionsForRole(parsed.data.role, parsed.data.permissions);

  if (
    permissions.some((permission) => !canAssignPermission(session.role, session.permissions, permission))
    || (permissions.includes("users.manage") && parsed.data.role !== "Admin" && parsed.data.role !== "Super Admin")
  ) {
    return NextResponse.json({ error: "You cannot assign one or more of the selected permissions." }, { status: 403 });
  }

  try {
    await connectToDatabase();
    if (await User.exists({ email: parsed.data.email })) {
      return NextResponse.json({ error: "An account already exists for this email address." }, { status: 409 });
    }

    const now = new Date();
    await UserInvite.deleteMany({ email: parsed.data.email, acceptedAt: null, expiresAt: { $lte: now } });
    if (await UserInvite.exists({ email: parsed.data.email, acceptedAt: null })) {
      return NextResponse.json({ error: "An invitation is already pending for this email address." }, { status: 409 });
    }

    if ("password" in parsed.data && typeof parsed.data.password === "string") {
      if (parsed.data.role === "Supplier" && (parsed.data.supplierName?.length ?? 0) < 2) {
        return NextResponse.json({ error: "Enter the supplier name." }, { status: 400 });
      }
      await User.create({
        name: parsed.data.name,
        email: parsed.data.email,
        role: parsed.data.role,
        permissions,
        supplierName: parsed.data.role === "Supplier" ? parsed.data.supplierName : undefined,
        passwordHash: await bcrypt.hash(parsed.data.password, 12),
        isActive: true,
        skipOtpOnFirstSignIn: true,
      });
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const invite = await UserInvite.create({
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      permissions,
      supplierName: parsed.data.supplierName,
      tokenHash,
      expiresAt,
      acceptedAt: null,
      createdBy: session.sub,
    });

    try {
      const inviteUrl = new URL("/accept-invite", getAppBaseUrl(request));
      inviteUrl.searchParams.set("token", token);
      await sendUserInviteEmail({
        recipient: invite.email,
        recipientName: invite.name,
        role: invite.role,
        inviteUrl: inviteUrl.toString(),
      });
    } catch (mailError) {
      await UserInvite.deleteOne({ _id: invite._id, acceptedAt: null });
      console.error("User invite email failed:", mailError instanceof Error ? mailError.message : "Unknown mail error");
      return NextResponse.json(
        { error: "The invitation email could not be sent. Check the mail and APP_URL configuration, then try again." },
        { status: 503 },
      );
    }

    return NextResponse.json({
      ok: true,
      invitation: {
        id: String(invite._id),
        email: invite.email,
        expiresAt: expiresAt.toISOString(),
      },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Check the invitation details and try again." }, { status: 400 });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "An account or invitation already exists for this email address." }, { status: 409 });
    }
    if (direct) console.error("User creation failed.");
    else console.error("User invitation failed:", error);
    return NextResponse.json({ error: direct ? "We could not add this user right now." : "We could not create this invitation right now." }, { status: 500 });
  }
}
