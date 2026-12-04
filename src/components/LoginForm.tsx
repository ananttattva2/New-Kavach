"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { EyeIcon } from "@/components/EyeIcon";

type FieldErrors = { email?: string; password?: string; code?: string };
type LoginResponse = { ok?: boolean; error?: string; requiresOtp?: boolean; challengeId?: string; maskedEmail?: string };

const inputClass =
  "kj-focus-ring h-[46px] w-full rounded-xl border bg-white pl-11 pr-4 text-[14px] text-[#1E293B] shadow-[0_1px_2px_rgba(23,43,36,0.03)] transition placeholder:text-[#94A3B8] hover:border-[#d6c3b0] focus:border-[#ea7c2c] focus:ring-4 focus:ring-[#f4b860]/25 focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F1F5F9]";

const inputIcon =
  "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]";

export default function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [challengeId, setChallengeId] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");

  async function handleCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const errors: FieldErrors = {};
    if (!email) errors.email = "Enter your email address.";
    else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Enter a valid email address.";
    if (!password) errors.password = "Enter your password.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember: form.get("remember") === "on" }),
      });
      const data = (await response.json()) as LoginResponse;
      if (response.ok && data.ok && data.requiresOtp === false) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }
      if (!response.ok || !data.requiresOtp || !data.challengeId) {
        setError(data.error ?? "Unable to start verification. Please try again.");
        return;
      }
      setChallengeId(data.challengeId);
      setMaskedEmail(data.maskedEmail ?? email);
      setFieldErrors({});
      setStep("otp");
      setNotice("A verification code has been sent.");
    } catch {
      setError("Unable to reach KAVACH. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
    if (!/^\d{6}$/.test(code)) {
      setFieldErrors({ code: "Enter the 6-digit verification code." });
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, code }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to verify the code. Please try again.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach KAVACH. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    setError("");
    setNotice("");
    setResending(true);
    try {
      const response = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to resend the code.");
        return;
      }
      setNotice("A new verification code has been sent.");
    } catch {
      setError("Unable to resend the code. Check your connection and try again.");
    } finally {
      setResending(false);
    }
  }

  function returnToCredentials() {
    setStep("credentials");
    setChallengeId("");
    setMaskedEmail("");
    setError("");
    setNotice("");
    setFieldErrors({});
  }

  if (step === "otp") {
    return (
      <form onSubmit={handleOtp} noValidate className="mt-5 space-y-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#EEF2FF] px-4 py-3 text-sm leading-6 text-[#64748B]">
          Enter the 6-digit code sent to <span className="font-semibold text-[#1E293B]">{maskedEmail}</span>. It expires in 5 minutes.
        </div>
        {notice && <div role="status" className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-3 text-sm text-[#4f46e5]">{notice}</div>}
        {error && <div role="alert" className="rounded-xl border border-[#D9AAA3] bg-[#FFF4F1] px-4 py-3 text-sm leading-6 text-[#8C3025]">{error}</div>}
        <div>
          <label htmlFor="code" className="mb-2 block text-sm font-semibold text-[#334155]">Verification code</label>
          <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} pattern="[0-9]{6}" disabled={loading} aria-invalid={Boolean(fieldErrors.code)} aria-describedby={fieldErrors.code ? "code-error" : "code-help"} className={`${inputClass} text-center text-xl font-bold tracking-[0.35em] ${fieldErrors.code ? "border-[#B84B3D]" : "border-[#E2E8F0]"}`} placeholder="000000" />
          {fieldErrors.code ? <p id="code-error" className="mt-1.5 text-sm text-[#A33D31]">{fieldErrors.code}</p> : <p id="code-help" className="mt-1.5 text-xs text-[#64748B]">Only the latest code can be used.</p>}
        </div>
        <button type="submit" disabled={loading || resending} className="kj-focus-ring flex h-[46px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#f97316] to-[#fb923c] px-5 text-sm font-bold text-white shadow-[0_10px_22px_rgba(234,124,44,0.35)] transition hover:from-[#ea620c] hover:to-[#f08424] active:translate-y-px disabled:cursor-wait disabled:opacity-70">
          {loading ? <><span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />Verifying…</> : "Verify and sign in"}
        </button>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <button type="button" onClick={returnToCredentials} disabled={loading || resending} className="kj-focus-ring rounded font-semibold text-[#64748B] underline-offset-4 hover:text-[#ea7c2c] hover:underline">Back to sign in</button>
          <button type="button" onClick={resendCode} disabled={loading || resending} className="kj-focus-ring rounded font-semibold text-[#ea7c2c] underline-offset-4 hover:underline disabled:cursor-wait disabled:opacity-60">{resending ? "Sending…" : "Resend code"}</button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleCredentials} noValidate className="mt-5 space-y-4">
      {error && <div role="alert" className="rounded-xl border border-[#D9AAA3] bg-[#FFF4F1] px-4 py-3 text-sm leading-6 text-[#8C3025]">{error}</div>}
      <div>
        <label htmlFor="email" className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[#3730A3]">Email Address</label>
        <div className="relative">
          <span className={inputIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5 12 13l9-5.5M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" />
            </svg>
          </span>
          <input id="email" name="email" type="email" autoComplete="email" autoFocus inputMode="email" disabled={loading} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "email-error" : undefined} className={`${inputClass} ${fieldErrors.email ? "border-[#B84B3D]" : "border-[#E2E8F0]"}`} placeholder="you@company.com" />
        </div>
        {fieldErrors.email && <p id="email-error" className="mt-1.5 text-sm text-[#A33D31]">{fieldErrors.email}</p>}
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-[#3730A3]">Password</label>
        <div className="relative">
          <span className={inputIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          </span>
          <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" disabled={loading} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? "password-error" : undefined} className={`${inputClass} pr-12 ${fieldErrors.password ? "border-[#B84B3D]" : "border-[#E2E8F0]"}`} placeholder="Enter your password" />
          <button type="button" onClick={() => setShowPassword((value) => !value)} disabled={loading} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="kj-focus-ring absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F3EDE5] hover:text-[#ea7c2c]"><EyeIcon hidden={showPassword} /></button>
        </div>
        {fieldErrors.password && <p id="password-error" className="mt-1.5 text-sm text-[#A33D31]">{fieldErrors.password}</p>}
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5 text-[#4F46E5]">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 5 6v5c0 4.6 2.8 8.2 7 10 4.2-1.8 7-5.4 7-10V6l-7-3Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-5" />
          </svg>
          Secure OTP enabled
        </span>
        <Link href="/forgot-password" className="kj-focus-ring rounded text-xs font-semibold text-[#ea7c2c] underline-offset-4 hover:underline">Forgot Password?</Link>
      </div>

      <button type="submit" disabled={loading} className="kj-focus-ring flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#fb923c] px-5 text-sm font-bold text-white shadow-[0_10px_22px_rgba(234,124,44,0.35)] transition hover:from-[#ea620c] hover:to-[#f08424] active:translate-y-px disabled:cursor-wait disabled:opacity-70">
        {loading ? <><span className="mr-1 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />Sending code…</> : (
          <>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
            Sign In
          </>
        )}
      </button>
    </form>
  );
}
