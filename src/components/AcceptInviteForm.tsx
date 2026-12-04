"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type InviteDetails = { name: string; email: string; role: string; expiresAt: string };

export default function AcceptInviteForm({ token }: { token: string }) {
  const [invite, setInvite] = useState<InviteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadInvite() {
      try {
        const response = await fetch(`/api/auth/accept-invite?token=${encodeURIComponent(token)}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "This invitation link is no longer available.");
        if (mounted) setInvite(result);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "We could not verify this invitation.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void loadInvite();
    return () => { mounted = false; };
  }, [token]);

  async function acceptInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 12) {
      setError("Use a password with at least 12 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "We could not set up your account.");
      setAccepted(true);
    } catch (acceptError) {
      setError(acceptError instanceof Error ? acceptError.message : "We could not set up your account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#EEF2FF] px-4 py-10 dark:bg-[#0F172A]">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_12px_40px_rgba(23,43,36,0.09)] dark:bg-[#1E293B] sm:p-8">
        <div className="mb-6 grid h-11 w-11 place-items-center rounded-xl bg-[#EEF2FF] text-sm font-extrabold tracking-tight text-[#4f46e5] dark:bg-[#334155] dark:text-[#C7D2FE]">AK</div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">KAVACH invitation</p>
        <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1E293B] dark:text-[#EEF2FF]">{accepted ? "Your account is ready" : "Set up your account"}</h1>

        {loading ? (
          <p className="mt-5 text-sm text-[#64748B] dark:text-[#94A3B8]">Verifying your secure invitation…</p>
        ) : accepted ? (
          <div className="mt-5">
            <p role="status" className="rounded-xl bg-[#EEF2FF] px-4 py-3 text-sm leading-6 text-[#4f46e5] dark:bg-[#1E293B] dark:text-[#C7D2FE]">Your password has been set. You can now sign in with your email and password.</p>
            <Link href="/login" className="kj-focus-ring mt-5 flex min-h-11 items-center justify-center rounded-lg bg-[#4f46e5] px-4 text-sm font-bold text-white hover:bg-[#4338CA]">Go to sign in</Link>
          </div>
        ) : invite ? (
          <>
            <p className="mt-2 text-sm leading-6 text-[#64748B] dark:text-[#94A3B8]">
              Welcome, <span className="font-semibold text-[#334155] dark:text-[#E0E7FF]">{invite.name}</span>. You were invited as <span className="font-semibold text-[#334155] dark:text-[#E0E7FF]">{invite.role}</span>.
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">{invite.email}</p>
            <form onSubmit={(event) => void acceptInvitation(event)} className="mt-6 space-y-4">
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">New password
                <input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="kj-focus-ring mt-1.5 h-11 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#1E293B] ring-1 ring-[#E2E8F0] focus:bg-white dark:bg-[#1E293B] dark:text-[#EEF2FF] dark:ring-[#475569]" />
              </label>
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Confirm password
                <input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="kj-focus-ring mt-1.5 h-11 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#1E293B] ring-1 ring-[#E2E8F0] focus:bg-white dark:bg-[#1E293B] dark:text-[#EEF2FF] dark:ring-[#475569]" />
              </label>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Use at least 12 characters. This invitation can only be used once.</p>
              {error && <p role="alert" className="rounded-lg bg-[#FFF4F1] px-3 py-2.5 text-sm text-[#9A3B2E] dark:bg-[#382723] dark:text-[#F2A7A0]">{error}</p>}
              <button type="submit" disabled={saving} className="kj-focus-ring flex min-h-11 w-full items-center justify-center rounded-lg bg-[#4f46e5] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-wait disabled:opacity-60">{saving ? "Setting up account…" : "Set password and accept"}</button>
            </form>
          </>
        ) : (
          <div className="mt-5">
            <p role="alert" className="rounded-xl bg-[#FFF4F1] px-4 py-3 text-sm leading-6 text-[#9A3B2E] dark:bg-[#382723] dark:text-[#F2A7A0]">{error || "This invitation link is no longer available."}</p>
            <Link href="/login" className="mt-5 inline-flex text-sm font-semibold text-[#4f46e5] hover:underline dark:text-[#C7D2FE]">Return to sign in</Link>
          </div>
        )}
      </section>
    </main>
  );
}
