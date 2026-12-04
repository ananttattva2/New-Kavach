import Breadcrumb from "@/components/dashboard/Breadcrumb";
import ClientConnectDirectory, { type ConnectedCompany } from "@/components/dashboard/ClientConnectDirectory";
import { requireNavigationAccess } from "@/lib/auth";
import { normalizeCompanyName } from "@/lib/company-identity";
import { clientVisibilityFilter } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

export default async function ClientConnectPage() {
  const session = await requireNavigationAccess("/dashboard/client-connect");
  await connectToDatabase();

  const registrations = await PiboRegistration.find({
    ...clientVisibilityFilter(session.role, session.sub),
    status: "submitted",
  })
    .select("basicInfo.legalName basicInfo.tradeName basicInfo.piboCategory basicInfo.financialYear address.registered.state address.communication.state wasteModule companyKey createdBy")
    .sort({ "basicInfo.financialYear": -1, updatedAt: -1, _id: 1 })
    .lean();

  const companies = new Map<string, ConnectedCompany>();
  for (const registration of registrations) {
    const { legalName, tradeName, piboCategory, financialYear } = registration.basicInfo;
    const wasteModule = registration.wasteModule ?? "plastic-waste";
    const id = String(registration._id);
    const companyKey = registration.companyKey || normalizeCompanyName(legalName) || id;
    const key = JSON.stringify([registration.createdBy, wasteModule, companyKey]);
    const state = registration.address?.registered?.state || registration.address?.communication?.state || "";
    const record = { id, financialYear, legalName, entityType: piboCategory, state };
    const company = companies.get(key);
    if (company) {
      company.records.push(record);
    } else {
      companies.set(key, { legalName, tradeName, entityType: piboCategory, wasteModule, records: [record] });
    }
  }
  const directory = Array.from(companies.values()).sort((a, b) => a.legalName.localeCompare(b.legalName));

  return (
    <main className="min-h-[calc(100dvh-72px)] bg-slate-100 px-4 py-6 sm:px-6 lg:px-8 dark:bg-[#0F172A]">
      <Breadcrumb items={[{ label: "Client Connect" }]} />
      <ClientConnectDirectory companies={directory} />
    </main>
  );
}
