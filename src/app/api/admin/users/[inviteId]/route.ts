import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { canManageUsers } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";
import UserInvite from "@/models/UserInvite";

type RouteContext = { params: Promise<{ inviteId: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to manage invitations." }, { status: 401 });
  if (!canManageUsers(session.role, session.permissions)) {
    return NextResponse.json({ error: "You do not have permission to manage users." }, { status: 403 });
  }

  const { inviteId } = await params;
  if (!isValidObjectId(inviteId)) {
    return NextResponse.json({ error: "This invitation could not be found." }, { status: 404 });
  }

  try {
    await connectToDatabase();
    const result = await UserInvite.deleteOne({ _id: inviteId, acceptedAt: null });
    if (!result.deletedCount) {
      return NextResponse.json({ error: "This invitation is no longer pending." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Invitation cancellation failed:", error);
    return NextResponse.json({ error: "We could not cancel this invitation right now." }, { status: 500 });
  }
}
