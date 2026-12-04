import { redirect } from "next/navigation";
import { requireNavigationAccess, requirePermission } from "@/lib/auth";

export default async function LegacyPiboRegistrationPage({ searchParams }: {
  searchParams: Promise<{ registrationId?: string | string[] }>;
}) {
  await requireNavigationAccess("/dashboard/plastic-waste");
  await requirePermission("clients.manage");
  const { registrationId } = await searchParams;
  const id = Array.isArray(registrationId) ? registrationId[0] : registrationId;
  redirect(`/dashboard/plastic-waste/add-client/pibo${id ? `?registrationId=${encodeURIComponent(id)}` : ""}`);
}
