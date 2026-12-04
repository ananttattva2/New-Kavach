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
    <main className="flex min-h-dvh items-center justify-center bg-[#F7FAF8] px-4 py-10 dark:bg-[#101A16]">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_12px_40px_rgba(23,43,36,0.09)] dark:bg-[#1A2921] sm:p-8">
        <div className="mb-6 grid h-11 w-11 place-items-center rounded-xl bg-[#E6F4EA] text-sm font-extrabold tracking-tight text-[#276749] dark:bg-[#29483A] dark:text-[#A9DBBE]">AK</div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#276749] dark:text-[#87C9A5]">KAVACH invitation</p>
        <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#172B24] dark:text-[#F0F5F2]">{accepted ? "Your account is ready" : "Set up your account"}</h1>

        {loading ? (
          <p className="mt-5 text-sm text-[#687A70] dark:text-[#AAB8B0]">Verifying your secure invitation…</p>
        ) : accepted ? (
          <div className="mt-5">
            <p role="status" className="rounded-xl bg-[#EDF7F0] px-4 py-3 text-sm leading-6 text-[#276749] dark:bg-[#20372A] dark:text-[#A9DBBE]">Your password has been set. You can now sign in with your email and password.</p>
            <Link href="/login" className="kj-focus-ring mt-5 flex min-h-11 items-center justify-center rounded-lg bg-[#276749] px-4 text-sm font-bold text-white hover:bg-[#1F553B]">Go to sign in</Link>
          </div>
        ) : invite ? (
          <>
            <p className="mt-2 text-sm leading-6 text-[#687A70] dark:text-[#AAB8B0]">
              Welcome, <span className="font-semibold text-[#31463C] dark:text-[#DCE7E1]">{invite.name}</span>. You were invited as <span className="font-semibold text-[#31463C] dark:text-[#DCE7E1]">{invite.role}</span>.
            </p>
            <p className="mt-1 text-xs text-[#75867D] dark:text-[#AAB8B0]">{invite.email}</p>
            <form onSubmit={(event) => void acceptInvitation(event)} className="mt-6 space-y-4">
              <label className="block text-xs font-semibold text-[#40564A] dark:text-[#D2DED7]">New password
                <input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="kj-focus-ring mt-1.5 h-11 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#172B24] ring-1 ring-[#DCE7DF] focus:bg-white dark:bg-[#21342A] dark:text-[#EDF3EF] dark:ring-[#3A5144]" />
              </label>
              <label className="block text-xs font-semibold text-[#40564A] dark:text-[#D2DED7]">Confirm password
                <input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="kj-focus-ring mt-1.5 h-11 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#172B24] ring-1 ring-[#DCE7DF] focus:bg-white dark:bg-[#21342A] dark:text-[#EDF3EF] dark:ring-[#3A5144]" />
              </label>
              <p className="text-xs text-[#75867D] dark:text-[#AAB8B0]">Use at least 12 characters. This invitation can only be used once.</p>
              {error && <p role="alert" className="rounded-lg bg-[#FFF4F1] px-3 py-2.5 text-sm text-[#9A3B2E] dark:bg-[#382723] dark:text-[#F2A7A0]">{error}</p>}
              <button type="submit" disabled={saving} className="kj-focus-ring flex min-h-11 w-full items-center justify-center rounded-lg bg-[#276749] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#1F553B] disabled:cursor-wait disabled:opacity-60">{saving ? "Setting up account…" : "Set password and accept"}</button>
            </form>
          </>
        ) : (
          <div className="mt-5">
            <p role="alert" className="rounded-xl bg-[#FFF4F1] px-4 py-3 text-sm leading-6 text-[#9A3B2E] dark:bg-[#382723] dark:text-[#F2A7A0]">{error || "This invitation link is no longer available."}</p>
            <Link href="/login" className="mt-5 inline-flex text-sm font-semibold text-[#276749] hover:underline dark:text-[#A9DBBE]">Return to sign in</Link>
          </div>
        )}
      </section>
    </main>
  );
}
