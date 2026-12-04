import Breadcrumb from "@/components/dashboard/Breadcrumb";
import PlasticWasteEntityGrid from "@/components/dashboard/PlasticWasteEntityGrid";
import { requireNavigationAccess, requirePermission } from "@/lib/auth";

export default async function AddPlasticWasteClientPage() {
  await requireNavigationAccess("/dashboard/plastic-waste");
  await requirePermission("clients.manage");

  return (
    <main className="min-h-[calc(100dvh-72px)] px-4 py-6 sm:px-6 sm:py-8 xl:px-10 xl:py-9">
      <div className="mx-auto max-w-[1480px]">
        <Breadcrumb items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Plastic Waste Clients", href: "/dashboard/plastic-waste/clients" },
          { label: "Add New Client" },
        ]} />

        <header className="mx-auto mt-6 max-w-2xl text-center sm:mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">Plastic Waste Registration</p>
          <h1 className="mt-2 text-2xl font-bold tracking-[-0.035em] text-[#1E293B] dark:text-[#EEF2FF] sm:text-[30px]">Register New Client</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#64748B] dark:text-[#94A3B8]">Choose the entity type to continue. The registration form and compliance requirements will be configured for the selected entity.</p>
        </header>

        <section aria-label="Choose a Plastic Waste entity type" className="mt-8 sm:mt-10"><PlasticWasteEntityGrid /></section>
      </div>
    </main>
  );
}
