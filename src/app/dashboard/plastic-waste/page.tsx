import { redirect } from "next/navigation";
import { requireNavigationAccess } from "@/lib/auth";

export default async function PlasticWastePage() {
  await requireNavigationAccess("/dashboard/plastic-waste");
  redirect("/dashboard/plastic-waste/clients");
}
