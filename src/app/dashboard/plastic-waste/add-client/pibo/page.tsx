import Breadcrumb from "@/components/dashboard/Breadcrumb";
import PiboRegistrationForm from "@/components/dashboard/PiboRegistrationForm";
import { requireNavigationAccess, requirePermission } from "@/lib/auth";

export default async function AddPiboClientPage({
  searchParams,
}: {
  searchParams: Promise<{ registrationId?: string | string[] }>;
}) {
  await requireNavigationAccess("/dashboard/plastic-waste");
  await requirePermission("clients.manage");
  const { registrationId } = await searchParams;
  const editing = typeof registrationId === "string" && Boolean(registrationId);

  return (
    <main className="min-h-[calc(100dvh-72px)] px-3 py-6 sm:px-4 sm:py-8 xl:px-6 xl:py-9">
      <div className="mx-auto w-full max-w-[1780px]">
        <Breadcrumb items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Plastic Waste Clients", href: "/dashboard/plastic-waste/clients" },
          ...(!editing ? [{ label: "Add New Client", href: "/dashboard/plastic-waste/add-client" }] : []),
          { label: editing ? "Edit Client" : "PIBO Registration" },
        ]} />
        <header className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E65B25]">Producer, Importer & Brand Owner</p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1E293B] dark:text-[#EEF2FF] sm:text-[28px]">{editing ? "Edit Client" : "Register New Client"}</h1>
          <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">{editing ? "Update the details for this financial year." : "Add the client details to begin the PIBO registration."}</p>
        </header>
        <section aria-label="PIBO client registration" className="mt-6"><PiboRegistrationForm /></section>
      </div>
    </main>
  );
}
