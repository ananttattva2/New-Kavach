import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { prepareLoginResponse } from "@/lib/login-session";
import { sendLoginOtpEmail } from "@/lib/mail";
import { generateOtp, hashOtp, maskEmail, OTP_TTL_MS } from "@/lib/otp";
import { loginSchema } from "@/lib/validation";
import LoginOtp from "@/models/LoginOtp";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Check the information you entered." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const email = parsed.data.email.toLowerCase();
    const user = await User.findOne({ email }).select("+passwordHash");
    const passwordMatches = user
      ? await bcrypt.compare(parsed.data.password, user.passwordHash)
      : await bcrypt.compare(parsed.data.password, "$2b$12$C6UzMDM.H6dfI/f/IKcEe.3QpS5p/8G5oUbT5F0W4UjVQZLr9tCxe");

    if (!user || !passwordMatches || !user.isActive) {
      return NextResponse.json({ error: "The email or password is incorrect." }, { status: 401 });
    }

    if (user.skipOtpOnFirstSignIn && !user.lastLoginAt) {
      const response = await prepareLoginResponse(user, parsed.data.remember);
      const consumed = await User.updateOne(
        { _id: user._id, isActive: true, passwordHash: user.passwordHash, skipOtpOnFirstSignIn: true, lastLoginAt: null },
        { $set: { lastLoginAt: new Date(), skipOtpOnFirstSignIn: false } },
      );
      if (consumed.modifiedCount === 1) return response;
      return NextResponse.json({ error: "Your first sign-in has already been used. Sign in again to request a verification code." }, { status: 409 });
    }

    await LoginOtp.deleteMany({ userId: user._id });
    const code = generateOtp();
    const now = new Date();
    const challenge = await LoginOtp.create({
      userId: user._id,
      codeHash: hashOtp(code),
      remember: parsed.data.remember,
      attempts: 0,
      expiresAt: new Date(now.getTime() + OTP_TTL_MS),
      lastSentAt: now,
    });

    try {
      await sendLoginOtpEmail({ recipient: user.email, recipientName: user.name, code });
    } catch (mailError) {
      await LoginOtp.deleteOne({ _id: challenge._id });
      console.error("OTP email delivery failed:", mailError instanceof Error ? mailError.message : "Unknown mail error");
      return NextResponse.json(
        { error: "We could not send your verification code. Please try again or contact your administrator." },
        { status: 503 },
      );
    }

    return NextResponse.json({
      ok: true,
      requiresOtp: true,
      challengeId: challenge.id,
      maskedEmail: maskEmail(user.email),
    });
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json(
      { error: "We could not sign you in right now. Please try again." },
      { status: 500 },
    );
  }
}
