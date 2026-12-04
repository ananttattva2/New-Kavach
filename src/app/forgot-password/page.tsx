import Link from "next/link";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fbfaf6] px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-[#dfe4df] bg-white p-7 shadow-[0_16px_55px_rgba(18,55,41,0.08)] sm:p-10">
        <Link href="/login" className="kj-focus-ring inline-block rounded text-lg font-black tracking-[0.2em] text-[#123729]">KAVACH</Link>
        <p className="mt-10 text-xs font-bold uppercase tracking-[0.17em] text-[#1f6248]">Account recovery</p>
        <h1 className="mt-3 text-3xl font-bold tracking-[-0.035em] text-[#172019]">Forgot your password?</h1>
        <p className="mt-4 text-[15px] leading-7 text-[#657169]">Automated recovery email is not configured yet. Contact your KAVACH administrator to verify your identity and reset your access securely.</p>
        <div className="mt-8 rounded-xl border border-[#d8e4dc] bg-[#f1f6f2] p-4 text-sm leading-6 text-[#435149]">For your security, never share your password or session details with anyone.</div>
        <Link href="/login" className="kj-focus-ring mt-8 flex h-12 w-full items-center justify-center rounded-xl bg-[#194c39] px-5 text-sm font-bold text-white transition hover:bg-[#123729]">Return to sign in</Link>
      </section>
    </main>
  );
}
