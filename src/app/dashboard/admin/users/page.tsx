import Breadcrumb from "@/components/dashboard/Breadcrumb";
import UserManagementPanel from "@/components/dashboard/UserManagementPanel";
import { requirePermission } from "@/lib/auth";
import { canManageUsers } from "@/lib/permissions";
import { redirect } from "next/navigation";

export default async function UserManagementPage() {
  const session = await requirePermission("users.manage");
  if (!canManageUsers(session.role, session.permissions)) redirect("/dashboard");

  return (
    <main className="min-h-[calc(100dvh-72px)] px-3 py-6 sm:px-4 sm:py-8 xl:px-6 xl:py-9">
      <div className="mx-auto w-full max-w-[1780px]">
        <Breadcrumb items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Administration" },
          { label: "User management" },
        ]} />
        <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#276749] dark:text-[#87C9A5]">Administration</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#172B24] dark:text-[#F0F5F2] sm:text-[28px]">User management</h1>
            <p className="mt-2 text-sm text-[#5E7066] dark:text-[#AAB8B0]">Invite teammates, assign a role, and choose what they can access.</p>
          </div>
        </header>
        <section className="mt-6" aria-label="Manage KAVACH users">
          <UserManagementPanel actorRole={session.role} actorPermissions={session.permissions} />
        </section>
      </div>
    </main>
  );
}
