import Breadcrumb from "@/components/dashboard/Breadcrumb";
import { requirePermission } from "@/lib/auth";
import { canManageUsers } from "@/lib/permissions";
import { PERMISSION_DETAILS, ROLE_DEFAULT_PERMISSIONS, type PermissionId } from "@/lib/permissions";
import { ROLE_SUMMARIES, USER_ROLES } from "@/lib/roles";
import { redirect } from "next/navigation";

export default async function RolesPermissionsPage() {
  const session = await requirePermission("users.manage");
  if (!canManageUsers(session.role, session.permissions)) redirect("/dashboard");

  const roles = USER_ROLES;
  const permissionGroups = Array.from(new Set(Object.values(PERMISSION_DETAILS).map((p) => p.group)));

  return (
    <main className="min-h-[calc(100dvh-72px)] px-3 py-6 sm:px-4 sm:py-8 xl:px-6 xl:py-9">
      <div className="mx-auto w-full max-w-[1780px]">
        <Breadcrumb items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Administration" },
          { label: "Roles & permissions" },
        ]} />
        <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">Administration</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1E293B] dark:text-[#EEF2FF] sm:text-[28px]">Roles &amp; permissions</h1>
            <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">Review the default access each role grants. Assign roles from User management when inviting users.</p>
          </div>
        </header>

        <section className="mt-6 space-y-5" aria-label="Roles and permissions matrix">
          {permissionGroups.map((group) => (
            <div key={group} className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(23,43,36,0.06)] dark:bg-[#1E293B]">
              <div className="border-b border-[#E2E8F0] px-5 py-3.5 dark:border-[#334155]">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#334155] dark:text-[#E0E7FF]">{group}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#EEF2FF] text-[10px] uppercase tracking-[0.1em] text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]">
                    <tr>
                      <th className="px-5 py-3 font-bold">Permission</th>
                      {roles.map((role) => (
                        <th key={role} className="px-4 py-3 text-center font-bold">{role}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                    {Object.entries(PERMISSION_DETAILS)
                      .filter(([, detail]) => detail.group === group)
                      .map(([permissionId, detail]) => (
                        <tr key={permissionId} className="transition-colors hover:bg-[#EEF2FF] dark:hover:bg-[#1e293b]">
                          <td className="px-5 py-3.5">
                            <span className="block font-semibold text-[#1E293B] dark:text-[#E0E7FF]">{detail.label}</span>
                            <span className="mt-0.5 block text-xs text-[#64748B] dark:text-[#94A3B8]">{detail.description}</span>
                          </td>
                          {roles.map((role) => {
                            const granted = ROLE_DEFAULT_PERMISSIONS[role].includes(permissionId as PermissionId);
                            return (
                              <td key={role} className="px-4 py-3.5 text-center">
                                {granted ? (
                                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4f46e5] dark:bg-[#334155] dark:text-[#C7D2FE]" aria-label="Granted">
                                    <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5"><path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.42l-7.5 7.5a1 1 0 01-1.42 0l-3.5-3.5a1 1 0 011.42-1.42L8.5 12.08l6.79-6.79a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                                  </span>
                                ) : (
                                  <span className="text-[#CBD5E1] dark:text-[#475569]" aria-label="Not granted">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(23,43,36,0.06)] dark:bg-[#1E293B]">
            <div className="border-b border-[#E2E8F0] px-5 py-3.5 dark:border-[#334155]">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#334155] dark:text-[#E0E7FF]">Role descriptions</h2>
            </div>
            <dl className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
              {roles.map((role) => (
                <div key={role} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-sm font-semibold text-[#1E293B] dark:text-[#E0E7FF]">{role}</dt>
                  <dd className="text-sm text-[#64748B] dark:text-[#94A3B8]">{ROLE_SUMMARIES[role]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </main>
  );
}
