import { redirect } from "next/navigation";
import { requireNavigationAccess, requirePermission } from "@/lib/auth";

export default async function LegacyPlasticWasteRegisterPage() {
  await requireNavigationAccess("/dashboard/plastic-waste");
  await requirePermission("clients.manage");
  redirect("/dashboard/plastic-waste/add-client");
}
