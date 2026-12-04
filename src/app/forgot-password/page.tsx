import Link from "next/link";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fbfaf6] px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-[#e2e8f0] bg-white p-7 shadow-[0_16px_55px_rgba(18,55,41,0.08)] sm:p-10">
        <Link href="/login" className="kj-focus-ring inline-block rounded text-lg font-black tracking-[0.2em] text-[#312e81]">KAVACH</Link>
        <p className="mt-10 text-xs font-bold uppercase tracking-[0.17em] text-[#4338ca]">Account recovery</p>
        <h1 className="mt-3 text-3xl font-bold tracking-[-0.035em] text-[#0f172a]">Forgot your password?</h1>
        <p className="mt-4 text-[15px] leading-7 text-[#64748b]">Automated recovery email is not configured yet. Contact your KAVACH administrator to verify your identity and reset your access securely.</p>
        <div className="mt-8 rounded-xl border border-[#e0e7ff] bg-[#eef2ff] p-4 text-sm leading-6 text-[#475569]">For your security, never share your password or session details with anyone.</div>
        <Link href="/login" className="kj-focus-ring mt-8 flex h-12 w-full items-center justify-center rounded-xl bg-[#3730a3] px-5 text-sm font-bold text-white transition hover:bg-[#312e81]">Return to sign in</Link>
      </section>
    </main>
  );
}
