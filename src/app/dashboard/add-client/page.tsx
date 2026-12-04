import Breadcrumb from "@/components/dashboard/Breadcrumb";
import ModuleCard from "@/components/dashboard/ModuleCard";
import { DASHBOARD_MODULES, type DashboardModule } from "@/config/dashboard";
import { requirePermission } from "@/lib/auth";

const ADD_CLIENT_MODULES: readonly DashboardModule[] = DASHBOARD_MODULES.map((module): DashboardModule =>
  module.id === "plastic-waste"
    ? { ...module, href: "/dashboard/plastic-waste/add-client" }
    : module,
);

export default async function AddClientPage() {
  await requirePermission("clients.manage");

  return (
    <main className="min-h-[calc(100dvh-72px)] px-4 py-6 sm:px-6 sm:py-8 xl:px-10 xl:py-9">
      <div className="mx-auto max-w-[1480px]">
        <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Add Client" }]} />

        <header className="mt-7 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#276749] dark:text-[#88CDA7]">Client Registration</p>
          <h1 className="mt-2 text-2xl font-bold tracking-[-0.035em] text-[#172B24] dark:text-[#F0F5F2] sm:text-3xl">Choose a Waste Module</h1>
          <p className="mt-2 text-sm leading-6 text-[#5E7066] dark:text-[#AAB8B0]">Select a waste module first. Plastic Waste will take you to the PIBO, PWP, and Paper registration options.</p>
        </header>

        <section aria-labelledby="add-client-modules-heading" className="mt-8">
          <div className="mb-5">
            <h2 id="add-client-modules-heading" className="text-lg font-bold text-[#172B24] dark:text-[#EDF3EF]">Waste modules</h2>
            <p className="mt-1 text-sm text-[#5E7066] dark:text-[#9FB1A7]">Choose Plastic Waste to continue to its registration types.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-6 2xl:gap-6">
            {ADD_CLIENT_MODULES.map((module, index) => (
              <div key={module.id} className={`md:col-span-1 xl:col-span-2 ${index === 3 ? "xl:col-start-2" : index === 4 ? "xl:col-start-4" : ""}`}>
                <ModuleCard module={module} actionLabel="Continue" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
