import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { isOtpValid, OTP_MAX_ATTEMPTS } from "@/lib/otp";
import { permissionsForRole } from "@/lib/permissions";
import { verifyOtpSchema } from "@/lib/validation";
import LoginOtp from "@/models/LoginOtp";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const parsed = verifyOtpSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Check the verification code." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const challenge = await LoginOtp.findById(parsed.data.challengeId);
    if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
      if (challenge) await challenge.deleteOne();
      return NextResponse.json(
        { error: "This verification code has expired. Return to sign in for a new code." },
        { status: 410 },
      );
    }

    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      await challenge.deleteOne();
      return NextResponse.json(
        { error: "Too many incorrect attempts. Return to sign in for a new code." },
        { status: 429 },
      );
    }

    if (!isOtpValid(parsed.data.code, challenge.codeHash)) {
      challenge.attempts += 1;
      await challenge.save();
      const remaining = OTP_MAX_ATTEMPTS - challenge.attempts;
      return NextResponse.json(
        { error: remaining > 0 ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.` : "Too many incorrect attempts. Return to sign in for a new code." },
        { status: remaining > 0 ? 401 : 429 },
      );
    }

    const consumed = await LoginOtp.findOneAndDelete({
      _id: challenge._id,
      codeHash: challenge.codeHash,
    });
    if (!consumed) {
      return NextResponse.json({ error: "This verification code has already been used." }, { status: 409 });
    }

    const user = await User.findById(consumed.userId);
    if (!user || !user.isActive) {
      return NextResponse.json({ error: "This account is not available." }, { status: 403 });
    }

    const token = await createSessionToken(
      {
        sub: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: permissionsForRole(user.role, user.permissions),
        supplierName: user.supplierName ?? "",
      },
      consumed.remember,
    );
    user.lastLoginAt = new Date();
    await user.save();

    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(consumed.remember ? { maxAge: 60 * 60 * 24 * 30 } : {}),
    });
    return response;
  } catch (error) {
    console.error("OTP verification failed:", error);
    return NextResponse.json(
      { error: "We could not verify the code right now. Please try again." },
      { status: 500 },
    );
  }
}
