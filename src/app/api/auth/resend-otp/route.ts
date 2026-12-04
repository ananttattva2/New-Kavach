import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { sendLoginOtpEmail } from "@/lib/mail";
import { generateOtp, hashOtp, OTP_RESEND_DELAY_MS, OTP_TTL_MS } from "@/lib/otp";
import { resendOtpSchema } from "@/lib/validation";
import LoginOtp from "@/models/LoginOtp";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const parsed = resendOtpSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "The verification request is invalid." }, { status: 400 });
    }

    await connectToDatabase();
    const challenge = await LoginOtp.findById(parsed.data.challengeId);
    if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
      if (challenge) await challenge.deleteOne();
      return NextResponse.json(
        { error: "This verification request has expired. Return to sign in." },
        { status: 410 },
      );
    }

    const elapsed = Date.now() - challenge.lastSentAt.getTime();
    if (elapsed < OTP_RESEND_DELAY_MS) {
      const retryAfter = Math.ceil((OTP_RESEND_DELAY_MS - elapsed) / 1000);
      return NextResponse.json(
        { error: `Please wait ${retryAfter} seconds before requesting another code.`, retryAfter },
        { status: 429 },
      );
    }

    const user = await User.findById(challenge.userId);
    if (!user || !user.isActive) {
      await challenge.deleteOne();
      return NextResponse.json({ error: "This account is not available." }, { status: 403 });
    }

    const code = generateOtp();
    const now = new Date();
    challenge.codeHash = hashOtp(code);
    challenge.attempts = 0;
    challenge.lastSentAt = now;
    challenge.expiresAt = new Date(now.getTime() + OTP_TTL_MS);
    await challenge.save();

    try {
      await sendLoginOtpEmail({ recipient: user.email, recipientName: user.name, code });
    } catch (mailError) {
      await challenge.deleteOne();
      console.error("OTP resend failed:", mailError instanceof Error ? mailError.message : "Unknown mail error");
      return NextResponse.json(
        { error: "We could not resend the code. Return to sign in and try again." },
        { status: 503 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("OTP resend failed:", error);
    return NextResponse.json({ error: "We could not resend the code right now." }, { status: 500 });
  }
}
