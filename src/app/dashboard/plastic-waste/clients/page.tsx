import Breadcrumb from "@/components/dashboard/Breadcrumb";
import PlasticWasteClientList, { type PlasticWasteClientSummary } from "@/components/dashboard/PlasticWasteClientList";
import SupplierProductComplianceList from "@/components/dashboard/SupplierProductComplianceList";
import { requireNavigationAccess } from "@/lib/auth";
import { normalizeCompanyName } from "@/lib/company-identity";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { supplierPlantIds } from "@/lib/supplier-scoping";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

export default async function PlasticWasteClientsPage() {
  const session = await requireNavigationAccess("/dashboard/plastic-waste");
  await connectToDatabase();

  const isSupplier = session.role === "Supplier";
  const visibilityFilter = isSupplier ? {} : clientVisibilityFilter(session.role, session.sub);
  const query = {
    ...visibilityFilter,
    $or: [
      { wasteModule: "plastic-waste" as const },
      { wasteModule: { $exists: false } },
      { wasteModule: null },
    ],
  };

  const registrations = await PiboRegistration.find(query)
    .sort(isSupplier ? { updatedAt: -1 } : { "basicInfo.financialYear": -1, updatedAt: -1, _id: 1 })
    .lean();

  if (isSupplier) {
    const records = registrations.flatMap((registration) => {
      const plantIds = supplierPlantIds(registration.productCompliance, session.supplierName ?? "");
      const availablePlants = registration.consents
        ? [...registration.consents.cteDetails, ...registration.consents.ctoDetails]
        : [];
      const plants = plantIds.flatMap((id) => {
        const plant = availablePlants.find((item) => item.id === id);
        return plant ? [{ id, name: plant.plantName }] : [];
      });

      return plants.length
        ? [{
            registrationId: String(registration._id),
            companyName: registration.basicInfo.legalName,
            financialYear: registration.basicInfo.financialYear,
            plants,
          }]
        : [];
    });

    return <SupplierProductComplianceList records={records} />;
  }

  const clients: PlasticWasteClientSummary[] = registrations.map((registration) => ({
    id: String(registration._id),
    companyGroup: JSON.stringify([
      registration.createdBy,
      normalizeCompanyName(registration.basicInfo.legalName) || String(registration._id),
    ]),
    legalName: registration.basicInfo.legalName,
    tradeName: registration.basicInfo.tradeName,
    entityType: registration.basicInfo.piboCategory,
    financialYear: registration.basicInfo.financialYear,
    contactName: registration.basicInfo.coordinatingName || registration.basicInfo.authorisedName,
    contactEmail: registration.basicInfo.coordinatingEmail || registration.basicInfo.authorisedEmail,
    contactPhone: registration.basicInfo.coordinatingPhone || registration.basicInfo.authorisedPhone,
    state: registration.address?.registered?.state || registration.address?.communication?.state || "",
    status: registration.status ?? "draft",
    updatedDate: registration.updatedAt.toISOString().slice(0, 10),
  }));

  return (
    <main className="min-h-[calc(100dvh-72px)] px-3 py-6 sm:px-4 sm:py-8 xl:px-6 xl:py-9">
      <div className="mx-auto w-full max-w-[1780px]">
        <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Plastic Waste", href: "/dashboard/plastic-waste" }, { label: "Clients" }]} />
        <header className="mt-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">KAVACH Audit</p><h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1E293B] dark:text-[#EEF2FF] sm:text-[28px]">Plastic Waste Portfolio</h1><p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">Manage client registrations and open submitted audit records.</p></header>
        <section aria-label="Plastic Waste clients" className="mt-6">
          <PlasticWasteClientList
            clients={clients}
            canManage={hasPermission(session.permissions, "clients.manage")}
            canViewAudit={hasPermission(session.permissions, "audits.view")}
          />
        </section>
      </div>
    </main>
  );
}
