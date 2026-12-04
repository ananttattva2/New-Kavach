import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import ClientDetailedReport from "@/components/dashboard/ClientDetailedReport";
import { requireNavigationAccess, requirePermission } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { clientVisibilityFilter } from "@/lib/permissions";
import PiboRegistration from "@/models/PiboRegistration";

export default async function DetailedReportPage({ params }: { params: Promise<{ registrationId: string }> }) {
  const session = await requireNavigationAccess("/dashboard/client-connect");
  await requirePermission("audits.view");
  const { registrationId } = await params;
  if (!isValidObjectId(registrationId)) notFound();

  await connectToDatabase();
  const registration = await PiboRegistration.findOne({
    _id: registrationId, status: "submitted", ...clientVisibilityFilter(session.role, session.sub),
  }).select("basicInfo address documents consents productCompliance componentDetails pcrContent supplierDetails supplierCto fgSkuAudit").lean();
  if (!registration) notFound();

  return <ClientDetailedReport registration={registration} registrationId={registrationId} />;
}
