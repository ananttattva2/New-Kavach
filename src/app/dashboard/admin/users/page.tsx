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
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">Administration</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1E293B] dark:text-[#EEF2FF] sm:text-[28px]">User management</h1>
            <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">Invite teammates, assign a role, and choose what they can access.</p>
          </div>
        </header>
        <section className="mt-6" aria-label="Manage KAVACH users">
          <UserManagementPanel actorRole={session.role} actorPermissions={session.permissions} />
        </section>
      </div>
    </main>
  );
}
