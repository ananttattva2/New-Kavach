import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import ClientComplianceReport from "@/components/dashboard/ClientComplianceReport";
import { requireNavigationAccess } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { loadUrepTargets } from "@/models/UrepTarget";
import PiboRegistration from "@/models/PiboRegistration";

export default async function ClientConnectReportPage({ params }: {
  params: Promise<{ registrationId: string }>;
}) {
  const session = await requireNavigationAccess("/dashboard/client-connect");
  const { registrationId } = await params;
  if (!isValidObjectId(registrationId)) notFound();

  await connectToDatabase();
  const canViewAudit = hasPermission(session.permissions, "audits.view");
  const registration = await PiboRegistration.findOne({
    _id: registrationId,
    status: "submitted",
    ...clientVisibilityFilter(session.role, session.sub),
  })
    .select("basicInfo address documents consents wasteModule" + (canViewAudit ? " productCompliance componentDetails pcrContent supplierDetails fgSkuAudit" : ""))
    .lean();

  if (!registration) notFound();
  const urepTargets = canViewAudit && (registration.wasteModule ?? "plastic-waste") === "plastic-waste"
    ? await loadUrepTargets(registration.basicInfo.financialYear ?? "") : [];
  return <ClientComplianceReport registration={registration} registrationId={registrationId} canViewAudit={canViewAudit} urepTargets={urepTargets} />;
}
