import { isValidObjectId, Types } from "mongoose";
import { notFound, redirect } from "next/navigation";
import Breadcrumb from "@/components/dashboard/Breadcrumb";
import PiboAuditReview, { type PiboAuditReviewData } from "@/components/dashboard/PiboAuditReview";
import { requireNavigationAccess, requirePermission } from "@/lib/auth";
import { canEditUrepTargets, clientVisibilityFilter } from "@/lib/permissions";
import { supplierPlantIds } from "@/lib/supplier-scoping";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";
import { loadUrepTargets } from "@/models/UrepTarget";
import PiboRegistrationFile from "@/models/PiboRegistrationFile";

export default async function PiboAuditReviewPage({ params, searchParams, preAuditOnly = false }: {
  params: Promise<{ registrationId: string }>;
  preAuditOnly?: boolean;
  searchParams: Promise<{ submitted?: string | string[]; stage?: string | string[] }>;
}) {
  const session = await requireNavigationAccess(preAuditOnly ? "/dashboard/client-connect" : "/dashboard/plastic-waste");
  if (!preAuditOnly) await requirePermission("audits.view");
  const { registrationId } = await params;
  if (!isValidObjectId(registrationId)) notFound();

  await connectToDatabase();
  const isSupplier = session.role === "Supplier";
  const visibilityFilter = isSupplier ? {} : clientVisibilityFilter(session.role, session.sub);
  const registration = await PiboRegistration.findOne({ _id: registrationId, ...visibilityFilter, ...(preAuditOnly ? { status: "submitted" } : {}) }).lean();
  if (!registration) notFound();

  if (isSupplier) {
    const plantIds = supplierPlantIds(registration.productCompliance, session.supplierName ?? "");
    const availablePlants = registration.consents
      ? [...registration.consents.cteDetails, ...registration.consents.ctoDetails]
      : [];
    const firstMatchingPlant = plantIds.find((plantId) =>
      availablePlants.some((plant) => plant.id === plantId),
    );
    if (!firstMatchingPlant) notFound();

    redirect(`/dashboard/plastic-waste/audit/${encodeURIComponent(registrationId)}/onsite/${encodeURIComponent(firstMatchingPlant)}`);
  }

  const files = await PiboRegistrationFile.find({
    registrationId: new Types.ObjectId(registrationId),
    ...visibilityFilter,
  }).select("_id fileName").lean();
  const fileNameById = new Map(files.map((file) => [String(file._id), file.fileName]));
  const documents = {
    certificates: registration.documents.certificates.map((record) => ({ ...record, fileName: fileNameById.get(record.fileId) ?? "" })),
    msmeDetails: registration.documents.msmeDetails.map((record) => ({ ...record, fileName: fileNameById.get(record.fileId) ?? "" })),
  };
  const consents = registration.consents ? {
    ...registration.consents,
    cteDetails: registration.consents.cteDetails.map((record) => ({ ...record, fileName: fileNameById.get(record.fileId) ?? "" })),
    ctoDetails: registration.consents.ctoDetails.map((record) => ({ ...record, fileName: fileNameById.get(record.fileId) ?? "" })),
  } : null;
  const postAuditPlantRecords = Array.from(
    [...(registration.consents?.cteDetails ?? []), ...(registration.consents?.ctoDetails ?? [])]
      .filter((plant) => plant.plantName.trim())
      .reduce((plants, plant) => {
        const key = plant.plantName.trim().toLowerCase();
        if (!plants.has(key)) {
          plants.set(key, {
            id: plant.id,
            name: plant.plantName.trim(),
            location: plant.plantLocation.trim() || plant.plantAddress.trim(),
          });
        }
        return plants;
      }, new Map<string, { id: string; name: string; location: string }>())
      .values(),
  );
  const data: PiboAuditReviewData = {
    registrationId,
    basicInfo: registration.basicInfo,
    address: registration.address,
    documents,
    consents,
    postAuditPlants: preAuditOnly ? [] : postAuditPlantRecords.map((plant) => ({
        id: plant.id,
        name: plant.name,
        location: plant.location,
        finishedGoodRows: registration.productCompliance?.[plant.id] ?? [],
        componentRows: registration.componentDetails?.[plant.id] ?? [],
        supplierRows: registration.supplierDetails?.[plant.id] ?? [],
        pcrRows: registration.pcrContent?.[plant.id] ?? [],
        auditData: registration.fgSkuAudit?.[plant.id],
      })),
    status: registration.status,
  };
  const [query, urepTargets] = await Promise.all([searchParams, preAuditOnly ? [] : loadUrepTargets()]);
  const stageQuery = Array.isArray(query.stage) ? query.stage[0] : query.stage;
  const initialStage = stageQuery === "post-audit" || stageQuery === "onsite" ? stageQuery : "pre-audit";

  return (
    <main className="min-h-[calc(100dvh-72px)] px-3 py-6 sm:px-4 sm:py-8 xl:px-6 xl:py-9">
      <div className="mx-auto w-full max-w-[1780px]">
        <Breadcrumb items={preAuditOnly ? [{ label: "Client Connect", href: "/dashboard/client-connect" }, { label: "Pre-Audit Details" }] : [{ label: "Dashboard", href: "/dashboard" }, { label: "Plastic Waste", href: "/dashboard/plastic-waste" }, { label: "Client Audit Review" }]} />
        <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">{preAuditOnly ? "Pre-Audit Details" : "Client Audit Workflow"}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1E293B] dark:text-[#EEF2FF] sm:text-[28px]">{registration.basicInfo.legalName}</h1>
            <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">{preAuditOnly ? registration.basicInfo.financialYear : "Review the submitted client information before progressing through the audit stages."}</p>
          </div>
          <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#4f46e5] dark:border-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]">{registration.status === "submitted" ? "Submitted" : "Draft"}</span>
        </header>
        <section className="mt-6" aria-label="Client audit review">
          <PiboAuditReview
            data={data}
            submittedNow={query.submitted === "1"}
            canManage={!preAuditOnly && session.role === "Manager"}
            preAuditOnly={preAuditOnly}
            urepTargets={urepTargets}
            canEditTargets={!preAuditOnly && canEditUrepTargets(session.role, session.permissions)}
            initialStage={initialStage}
          />
        </section>
      </div>
    </main>
  );
}
