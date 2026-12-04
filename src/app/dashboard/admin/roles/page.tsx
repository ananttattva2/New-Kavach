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
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#276749] dark:text-[#87C9A5]">Administration</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#172B24] dark:text-[#F0F5F2] sm:text-[28px]">Roles &amp; permissions</h1>
            <p className="mt-2 text-sm text-[#5E7066] dark:text-[#AAB8B0]">Review the default access each role grants. Assign roles from User management when inviting users.</p>
          </div>
        </header>

        <section className="mt-6 space-y-5" aria-label="Roles and permissions matrix">
          {permissionGroups.map((group) => (
            <div key={group} className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(23,43,36,0.06)] dark:bg-[#1A2921]">
              <div className="border-b border-[#E7EEE9] px-5 py-3.5 dark:border-[#31453A]">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#31463C] dark:text-[#DCE7E1]">{group}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#F5F9F6] text-[10px] uppercase tracking-[0.1em] text-[#687A70] dark:bg-[#21342A] dark:text-[#AAB8B0]">
                    <tr>
                      <th className="px-5 py-3 font-bold">Permission</th>
                      {roles.map((role) => (
                        <th key={role} className="px-4 py-3 text-center font-bold">{role}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3EF] dark:divide-[#2A3D32]">
                    {Object.entries(PERMISSION_DETAILS)
                      .filter(([, detail]) => detail.group === group)
                      .map(([permissionId, detail]) => (
                        <tr key={permissionId} className="transition-colors hover:bg-[#F7FBF8] dark:hover:bg-[#203229]">
                          <td className="px-5 py-3.5">
                            <span className="block font-semibold text-[#243A2F] dark:text-[#E2ECE6]">{detail.label}</span>
                            <span className="mt-0.5 block text-xs text-[#75867D] dark:text-[#AAB8B0]">{detail.description}</span>
                          </td>
                          {roles.map((role) => {
                            const granted = ROLE_DEFAULT_PERMISSIONS[role].includes(permissionId as PermissionId);
                            return (
                              <td key={role} className="px-4 py-3.5 text-center">
                                {granted ? (
                                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E6F4EA] text-[#276749] dark:bg-[#29483A] dark:text-[#A9DBBE]" aria-label="Granted">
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

          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(23,43,36,0.06)] dark:bg-[#1A2921]">
            <div className="border-b border-[#E7EEE9] px-5 py-3.5 dark:border-[#31453A]">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#31463C] dark:text-[#DCE7E1]">Role descriptions</h2>
            </div>
            <dl className="divide-y divide-[#EEF3EF] dark:divide-[#2A3D32]">
              {roles.map((role) => (
                <div key={role} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-sm font-semibold text-[#243A2F] dark:text-[#E2ECE6]">{role}</dt>
                  <dd className="text-sm text-[#687A70] dark:text-[#AAB8B0]">{ROLE_SUMMARIES[role]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </main>
  );
}
