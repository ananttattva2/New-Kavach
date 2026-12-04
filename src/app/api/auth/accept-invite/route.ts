import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { acceptUserInviteSchema } from "@/lib/validation";
import User from "@/models/User";
import UserInvite from "@/models/UserInvite";

const inviteTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function GET(request: Request) {
  const token = inviteTokenSchema.safeParse(new URL(request.url).searchParams.get("token"));
  if (!token.success) {
    return NextResponse.json({ error: "This invitation link is invalid." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const invite = await UserInvite.findOne({
      tokenHash: hashToken(token.data),
      acceptedAt: null,
      expiresAt: { $gt: new Date() },
    }).select("name email role supplierName expiresAt").lean();
    if (!invite) {
      return NextResponse.json({ error: "This invitation has expired or has already been used." }, { status: 410 });
    }

    return NextResponse.json({
      name: invite.name,
      email: invite.email,
      role: invite.role,
      supplierName: invite.supplierName ?? "",
      expiresAt: invite.expiresAt.toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Invitation lookup failed:", error);
    return NextResponse.json({ error: "We could not verify this invitation right now." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const parsed = acceptUserInviteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your password and try again." },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const now = new Date();
    const invite = await UserInvite.findOneAndUpdate(
      {
        tokenHash: hashToken(parsed.data.token),
        acceptedAt: null,
        expiresAt: { $gt: now },
      },
      { $set: { acceptedAt: now } },
      { returnDocument: "before" },
    );
    if (!invite) {
      return NextResponse.json({ error: "This invitation has expired or has already been used." }, { status: 410 });
    }

    try {
      const passwordHash = await bcrypt.hash(parsed.data.password, 12);
      await User.create({
        name: invite.name,
        email: invite.email,
        passwordHash,
        role: invite.role,
        permissions: invite.permissions,
        supplierName: invite.supplierName,
        isActive: true,
      });
    } catch (error) {
      await UserInvite.updateOne({ _id: invite._id, acceptedAt: now }, { $set: { acceptedAt: null } });
      if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
        return NextResponse.json({ error: "An account already exists for this email address." }, { status: 409 });
      }
      throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Invitation acceptance failed:", error);
    return NextResponse.json({ error: "We could not set up your account right now." }, { status: 500 });
  }
}
