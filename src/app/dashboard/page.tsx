import { redirect } from "next/navigation";
import Breadcrumb from "@/components/dashboard/Breadcrumb";
import ModuleCard from "@/components/dashboard/ModuleCard";
import { DASHBOARD_MODULES } from "@/config/dashboard";
import { requirePermission } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export default async function DashboardPage() {
  const session = await requirePermission("dashboard.view");

  if (session.role === "Supplier") {
    redirect("/dashboard/plastic-waste");
  }

  const visibleModules = DASHBOARD_MODULES
    .map((module, index) => ({ module, index }))
    .filter(({ module }) => !module.requiredPermission || hasPermission(session.permissions, module.requiredPermission));
  const now = new Date();
  const currentDate = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(now);

  return (
    <main className="min-h-[calc(100dvh-72px)] px-4 py-6 sm:px-6 sm:py-8 xl:px-10 xl:py-9">
      <div className="mx-auto max-w-[1480px]">
        <Breadcrumb items={[{ label: "Dashboard" }]} />

        <section className="mt-7 flex flex-col gap-4 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#276749] dark:text-[#88CDA7]">Welcome back</p>
            <h1 className="text-2xl font-bold tracking-[-0.035em] text-[#172B24] dark:text-[#F0F5F2] sm:text-3xl lg:text-[34px]">{session.name}</h1>
          </div>
          <div className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-left shadow-[0_5px_16px_rgba(23,43,36,0.04)] sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#75867D] dark:text-[#91A198]">Today</p>
            <time dateTime={now.toISOString().slice(0, 10)} className="mt-1 block text-sm font-semibold text-[#31463C] dark:text-[#DCE7E1]">{currentDate}</time>
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-6 2xl:gap-6">
          {visibleModules.map(({ module, index }) => (
            <div
              key={module.id}
              className={`md:col-span-1 xl:col-span-2 ${index === 3 ? "xl:col-start-2" : index === 4 ? "xl:col-start-4" : ""}`}
            >
              <ModuleCard module={module} />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
