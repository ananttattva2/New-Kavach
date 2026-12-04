import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_RESEND_DELAY_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

function getOtpSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

export function generateOtp() {
  return randomInt(100000, 1000000).toString();
}

export function hashOtp(code: string) {
  return createHmac("sha256", getOtpSecret()).update(code).digest("hex");
}

export function isOtpValid(code: string, storedHash: string) {
  const candidate = Buffer.from(hashOtp(code), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"*".repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}
