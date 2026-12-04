import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getSession } from "@/lib/auth";

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");

  const features = [
    {
      title: "Secure & Reliable",
      desc: "Enterprise-grade security",
      icon: (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 5 6v5c0 4.6 2.8 8.2 7 10 4.2-1.8 7-5.4 7-10V6l-7-3Z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-5" />
        </svg>
      ),
    },
    {
      title: "Client Management",
      desc: "Streamlined onboarding",
      icon: (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1" />
          <circle cx="9" cy="8" r="3.2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M22 19v-1a4 4 0 0 0-3-3.87M16 4.13A3.2 3.2 0 0 1 16 10" />
        </svg>
      ),
    },
    {
      title: "Real-time Analytics",
      desc: "Track progress instantly",
      icon: (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m7 14 3-4 3 2 5-7" />
        </svg>
      ),
    },
  ];

  return (
    <main className="relative h-dvh overflow-hidden bg-[#0d3b2a] text-white">
      {/* Background gradients */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0d3b2a] via-[#175239] to-[#1e6b4a]" />
      <div className="pointer-events-none absolute -right-40 -top-32 h-[620px] w-[620px] rounded-full bg-[#ea7c2c]/40 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-200px] left-1/3 h-[500px] w-[500px] rounded-full bg-[#10b981]/20 blur-[120px]" />
      {/* Subtle dotted pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(circle, #ffffff 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1700px] flex-col px-5 py-5 sm:px-10 lg:px-16 lg:py-6">
        {/* Top bar */}
        <header className="flex shrink-0 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 backdrop-blur-sm ring-1 ring-white/20">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6 text-white">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 5 6v5c0 4.6 2.8 8.2 7 10 4.2-1.8 7-5.4 7-10V6l-7-3Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-5" />
              </svg>
            </div>
            <div className="leading-tight">
              <p className="text-lg font-extrabold tracking-tight">ANANT KAVACH</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">EPR Compliance Platform</p>
            </div>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/85 ring-1 ring-white/15 backdrop-blur-sm">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-5" />
                <circle cx="12" cy="12" r="9" />
              </svg>
              CPCB Aligned
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/85 ring-1 ring-white/15 backdrop-blur-sm">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-5" />
                <circle cx="12" cy="12" r="9" />
              </svg>
              PWMR 2022
            </span>
          </div>
        </header>

        {/* Body */}
        <div className="flex min-h-0 flex-1 items-stretch gap-8 py-6 lg:gap-14 lg:py-8">
          {/* Left content */}
          <section className="hidden min-w-0 flex-1 flex-col justify-between lg:flex">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 ring-1 ring-white/15 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#34d399]" />
                Trusted by 500+ compliance teams
              </span>

              <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] xl:text-5xl">
                Environmental
                <br />
                Compliance,
                <br />
                <span className="bg-gradient-to-r from-[#f4b860] to-[#f28c3b] bg-clip-text text-transparent">Made Simple.</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">
                Streamline Plastic Waste Management compliance with India&apos;s most trusted EPR audit platform. Track targets, manage suppliers, and generate audit-ready reports in minutes.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3">
                {features.map((f) => (
                  <div
                    key={f.title}
                    className="rounded-2xl bg-white/8 p-3 ring-1 ring-white/12 backdrop-blur-sm transition hover:bg-white/12"
                  >
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#34d399]/15 text-[#34d399]">
                      {f.icon}
                    </div>
                    <p className="text-sm font-bold text-white">{f.title}</p>
                    <p className="mt-1 text-xs text-white/60">{f.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <figure className="mt-6 border-l-2 border-[#f4b860]/60 pl-5">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="mb-1.5 h-5 w-5 text-[#f4b860]/70">
                <path d="M9.5 7C6.5 7 4 9.5 4 12.5V18h6v-5.5H7c0-1.9 1.1-3.5 2.5-3.5V7Zm10 0c-3 0-5.5 2.5-5.5 5.5V18h6v-5.5h-3c0-1.9 1.1-3.5 2.5-3.5V7Z" />
              </svg>
              <blockquote className="text-sm italic leading-6 text-white/85">
                &ldquo;ANANT KAVACH transformed our EPR compliance workflow. Audit-ready reports in hours instead of weeks.&rdquo;
              </blockquote>
              <figcaption className="mt-2 text-xs font-semibold text-white/60">
                — Compliance Officer, Leading FMCG Brand
              </figcaption>
            </figure>
          </section>

          {/* Right login card */}
          <section className="flex w-full min-h-0 items-center justify-center lg:w-[520px] lg:shrink-0 xl:w-[560px]">
            <div className="w-full rounded-[26px] bg-white p-7 text-[#172B24] shadow-[0_30px_80px_rgba(0,0,0,0.35)] ring-1 ring-black/5 sm:p-9">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EDF7F0] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#276749]">
                <span className="h-2 w-2 rounded-full bg-[#276749]" />
                Secure Login
              </span>
              <h2 className="mt-4 text-[28px] font-extrabold tracking-[-0.03em] text-[#172B24]">
                Welcome <span className="bg-gradient-to-r from-[#16a34a] to-[#276749] bg-clip-text text-transparent">Back!</span>
              </h2>
              <p className="mt-2 text-sm text-[#5E7066]">Sign in to your compliance dashboard.</p>

              <LoginForm />

              <p className="mt-6 text-center text-xs text-[#8B9A91]">
                © 2025 ANANT KAVACH Audit Platform. All rights reserved.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
