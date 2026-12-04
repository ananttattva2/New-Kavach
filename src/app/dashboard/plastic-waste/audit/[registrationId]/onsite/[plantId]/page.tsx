import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import Breadcrumb from "@/components/dashboard/Breadcrumb";
import Icon from "@/components/dashboard/Icon";
import ProductComplianceWorkspace from "@/components/dashboard/ProductComplianceWorkspace";
import { requireNavigationAccess, requirePermission } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { supplierNameMatches } from "@/lib/supplier-scoping";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

export default async function OnsitePlantAuditPage({ params }: {
  params: Promise<{ registrationId: string; plantId: string }>;
}) {
  const session = await requireNavigationAccess("/dashboard/plastic-waste");
  await requirePermission("audits.view");
  const { registrationId, plantId } = await params;
  if (!isValidObjectId(registrationId)) notFound();

  await connectToDatabase();
  const isSupplier = session.role === "Supplier";
  const visibilityFilter = isSupplier ? {} : clientVisibilityFilter(session.role, session.sub);
  const registration = await PiboRegistration.findOne({ _id: registrationId, ...visibilityFilter }).lean();
  if (!registration?.consents) notFound();

  const plant = [...registration.consents.cteDetails, ...registration.consents.ctoDetails]
    .find((item) => item.id === plantId);
  if (!plant) notFound();

  const allFgRows = registration.productCompliance?.[plantId] ?? [];
  const allComponentRows = registration.componentDetails?.[plantId] ?? [];
  const allSupplierRows = registration.supplierDetails?.[plantId] ?? [];

  let initialRows = allFgRows;
  let initialComponentRows = allComponentRows;
  let initialSupplierRows = allSupplierRows;

  if (isSupplier) {
    const supplierName = session.supplierName ?? "";
    const scopedFgRows = allFgRows.filter((row) => supplierNameMatches(row.supplierName, supplierName));
    const scopedFgIds = new Set(scopedFgRows.map((row) => row.id));

    const scopedComponentRows = allComponentRows.filter((row) => scopedFgIds.has(row.id));
    const scopedSupplierRows = allSupplierRows.filter((row) => scopedFgIds.has(row.sourceComponentId));

    initialRows = scopedFgRows;
    initialComponentRows = scopedComponentRows;
    initialSupplierRows = scopedSupplierRows;
  }

  const readOnly = !hasPermission(session.permissions, "audits.manage");

  return (
    <main className="min-h-[calc(100dvh-72px)] px-3 py-6 sm:px-4 sm:py-8 xl:px-6 xl:py-9">
      <div className="mx-auto w-full max-w-[1780px]">
        <Breadcrumb items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Plastic Waste", href: "/dashboard/plastic-waste" },
          { label: registration.basicInfo.legalName, href: `/dashboard/plastic-waste/audit/${registrationId}` },
          { label: "Onsite Audit" },
        ]} />

        <header className="mt-4 rounded-xl border border-[#DCE7DF] bg-white p-4 shadow-sm dark:border-[#354A40] dark:bg-[#213129] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#FFF5E8] text-[#D96520] dark:bg-[#443126] dark:text-[#F0A276]"><Icon name="factory" className="h-[18px] w-[18px]" /></span>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#276749] dark:text-[#87C9A5]">Onsite Audit</p>
                <h1 className="mt-0.5 truncate text-lg font-bold tracking-[-0.02em] text-[#172B24] dark:text-[#F0F5F2] sm:text-xl">{plant.plantName}</h1>
                <p className="mt-0.5 text-xs text-[#667085] dark:text-[#AAB8B0] sm:text-[13px]">{plant.plantLocation || plant.plantAddress || "Plant Unit"} · {registration.basicInfo.legalName}</p>
              </div>
            </div>
            <span className="rounded-full border border-[#B7DFC5] bg-[#ECF8F0] px-2.5 py-1 text-[11px] font-semibold text-[#167A45] dark:border-[#416A52] dark:bg-[#253D30] dark:text-[#9BD2AF]">{isSupplier ? "Supplier data entry" : readOnly ? "Read-only view" : "Audit workspace"}</span>
          </div>
        </header>

        <section className="mt-5" aria-label="Product compliance audit">
          <ProductComplianceWorkspace
            registrationId={registrationId}
            plantId={plantId}
            plantName={plant.plantName}
            companyName={registration.basicInfo.legalName}
            financialYear={registration.basicInfo.financialYear}
            initialRows={initialRows}
            initialImportFiles={isSupplier ? [] : registration.productComplianceImports?.[plantId] ?? []}
            initialComponentRows={initialComponentRows}
            initialPcrRows={isSupplier ? [] : registration.pcrContent?.[plantId] ?? []}
            initialSupplierRows={initialSupplierRows}
            initialSupplierCtoRows={isSupplier ? [] : registration.supplierCto?.[plantId] ?? []}
            initialFgSkuAudit={isSupplier ? undefined : registration.fgSkuAudit?.[plantId]}
            readOnly={readOnly}
            supplierView={isSupplier}
          />
        </section>
      </div>
    </main>
  );
}
