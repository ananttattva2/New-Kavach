"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Icon from "@/components/dashboard/Icon";
import { USER_ROLES, type UserRole } from "@/lib/roles";
import {
  canAssignPermission,
  canAssignRole,
  PERMISSION_DETAILS,
  PERMISSION_IDS,
  ROLE_DEFAULT_PERMISSIONS,
  normalizePermissions,
  type PermissionId,
} from "@/lib/permissions";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: PermissionId[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

type PendingInvitation = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: PermissionId[];
  expiresAt: string;
  createdAt: string;
  expired: boolean;
};

type UserData = { users: ManagedUser[]; invitations: PendingInvitation[] };
type InviteDraft = { name: string; email: string; role: UserRole; permissions: PermissionId[]; supplierName: string };

function initialDraft(actorRole: UserRole, actorPermissions: readonly PermissionId[]): InviteDraft {
  const role: UserRole = actorRole === "Super Admin" ? "Admin" : "Auditor";
  const permissions = ROLE_DEFAULT_PERMISSIONS[role].filter((permission) =>
    canAssignPermission(actorRole, actorPermissions, permission),
  );
  return { name: "", email: "", role, permissions: normalizePermissions(permissions), supplierName: "" };
}

function formatDate(value: string | null) {
  if (!value) return "Never";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value));
}

function permissionSummary(permissions: readonly PermissionId[]) {
  const labels = permissions.map((permission) => PERMISSION_DETAILS[permission].label);
  return labels.length ? labels.join(", ") : "No additional access";
}

export default function UserManagementPanel({
  actorRole,
  actorPermissions,
}: {
  actorRole: UserRole;
  actorPermissions: readonly PermissionId[];
}) {
  const [data, setData] = useState<UserData>({ users: [], invitations: [] });
  const [activeTab, setActiveTab] = useState<"users" | "invitations">("users");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [direct, setDirect] = useState(false);
  const [password, setPassword] = useState("");
  const [draft, setDraft] = useState<InviteDraft>(() => initialDraft(actorRole, actorPermissions));
  const [saving, setSaving] = useState(false);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "We could not load users.");
      setData({ users: result.users ?? [], invitations: result.invitations ?? [] });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "We could not load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/users", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "We could not load users.");
        if (active) setData({ users: result.users ?? [], invitations: result.invitations ?? [] });
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "We could not load users.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const assignableRoles = useMemo(
    () => USER_ROLES.filter((role) => canAssignRole(actorRole, role)),
    [actorRole],
  );
  const assignablePermissions = useMemo(
    () => PERMISSION_IDS.filter((permission) =>
      canAssignPermission(actorRole, actorPermissions, permission)
      && (permission !== "users.manage" || draft.role === "Admin" || draft.role === "Super Admin"),
    ),
    [actorRole, actorPermissions, draft.role],
  );
  const permissionGroups = useMemo(
    () => [...new Set(assignablePermissions.map((permission) => PERMISSION_DETAILS[permission].group))],
    [assignablePermissions],
  );

  function openUserDialog(createDirectly: boolean) {
    setDirect(createDirectly);
    setPassword("");
    setDraft(initialDraft(actorRole, actorPermissions));
    setError("");
    setNotice("");
    setDialogOpen(true);
  }

  function updateRole(role: UserRole) {
    const defaults = ROLE_DEFAULT_PERMISSIONS[role].filter((permission) =>
      canAssignPermission(actorRole, actorPermissions, permission)
      && (permission !== "users.manage" || role === "Admin" || role === "Super Admin"),
    );
    setDraft((current) => ({ ...current, role, permissions: normalizePermissions(defaults) }));
  }

  function updatePermission(permission: PermissionId, checked: boolean) {
    setDraft((current) => ({
      ...current,
      permissions: normalizePermissions(
        checked
          ? [...current.permissions, permission]
          : current.permissions.filter((selected) => selected !== permission),
      ),
    }));
  }

  async function submitUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(direct ? { ...draft, mode: "create", password } : draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? (direct ? "We could not add this user." : "We could not send this invitation."));
      setDialogOpen(false);
      setPassword("");
      setNotice(direct ? `User added for ${draft.email}.` : `Invitation sent to ${draft.email}.`);
      setActiveTab(direct ? "users" : "invitations");
      await loadUsers();
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : direct ? "We could not add this user." : "We could not send this invitation.");
    } finally {
      setSaving(false);
    }
  }

  async function cancelInvite(invite: PendingInvitation) {
    if (!window.confirm(`Cancel the invitation for ${invite.email}?`)) return;
    setBusyInviteId(invite.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${invite.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "We could not cancel this invitation.");
      setNotice(`Invitation for ${invite.email} was cancelled.`);
      await loadUsers();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "We could not cancel this invitation.");
    } finally {
      setBusyInviteId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#1E293B] dark:text-[#EEF2FF]">People</h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Manage workspace access for your team.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openUserDialog(true)} className="kj-focus-ring min-h-10 rounded-xl border border-indigo-200 px-4 text-sm font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:text-indigo-200 dark:hover:bg-indigo-950">
            Add user
          </button>
        <button type="button" onClick={() => openUserDialog(false)} className="kj-focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#4f46e5] px-4 text-sm font-bold text-white shadow-[0_4px_12px_rgba(39,103,73,0.18)] transition hover:bg-[#4338CA]">
          <Icon name="user" className="h-4 w-4" />
          Invite user
        </button>
        </div>
      </div>

      {notice && <p role="status" className="rounded-xl bg-[#EEF2FF] px-4 py-3 text-sm font-medium text-[#4f46e5] dark:bg-[#1E293B] dark:text-[#C7D2FE]">{notice}</p>}
      {error && !dialogOpen && <p role="alert" className="rounded-xl bg-[#FFF4F1] px-4 py-3 text-sm text-[#9A3B2E] dark:bg-[#382723] dark:text-[#F2A7A0]">{error}</p>}

      <section className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(23,43,36,0.06)] dark:bg-[#1E293B]">
        <div className="flex gap-1 border-b border-[#E2E8F0] px-3 pt-3 dark:border-[#334155] sm:px-5">
          <button type="button" onClick={() => setActiveTab("users")} aria-pressed={activeTab === "users"} className={`rounded-t-lg px-4 py-2.5 text-sm font-semibold transition ${activeTab === "users" ? "bg-[#EEF2FF] text-[#4f46e5] dark:bg-[#334155] dark:text-[#C7D2FE]" : "text-[#64748B] hover:bg-[#EEF2FF] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"}`}>
            Users <span className="ml-1 text-xs opacity-70">{data.users.length}</span>
          </button>
          <button type="button" onClick={() => setActiveTab("invitations")} aria-pressed={activeTab === "invitations"} className={`rounded-t-lg px-4 py-2.5 text-sm font-semibold transition ${activeTab === "invitations" ? "bg-[#EEF2FF] text-[#4f46e5] dark:bg-[#334155] dark:text-[#C7D2FE]" : "text-[#64748B] hover:bg-[#EEF2FF] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"}`}>
            Invitations <span className="ml-1 text-xs opacity-70">{data.invitations.length}</span>
          </button>
        </div>

        {loading ? (
          <div className="px-5 py-12 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">Loading people…</div>
        ) : activeTab === "users" ? (
          data.users.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#EEF2FF] text-[10px] uppercase tracking-[0.1em] text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]">
                  <tr><th className="px-5 py-3 font-bold">User</th><th className="px-4 py-3 font-bold">Role</th><th className="px-4 py-3 font-bold">Permissions</th><th className="px-4 py-3 font-bold">Last sign-in</th><th className="px-4 py-3 font-bold">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                  {data.users.map((user) => (
                    <tr key={user.id} className="transition-colors hover:bg-[#EEF2FF] dark:hover:bg-[#1e293b]">
                      <td className="px-5 py-3.5"><span className="block font-semibold text-[#1E293B] dark:text-[#E0E7FF]">{user.name}</span><span className="mt-0.5 block text-xs text-[#64748B] dark:text-[#94A3B8]">{user.email}</span></td>
                      <td className="px-4 py-3.5"><span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#475569] dark:bg-[#334155] dark:text-[#CBD5E1]">{user.role}</span></td>
                      <td className="max-w-[360px] px-4 py-3.5 text-xs leading-5 text-[#64748B] dark:text-[#94A3B8]" title={permissionSummary(user.permissions)}>{user.permissions.length} assigned</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{formatDate(user.lastLoginAt)}</td>
                      <td className="px-4 py-3.5"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${user.isActive ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E293B] dark:text-[#C7D2FE]" : "bg-[#F2F4F3] text-[#64748B] dark:bg-[#334155] dark:text-[#94A3B8]"}`}>{user.isActive ? "Active" : "Inactive"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-12 text-center"><p className="text-sm font-semibold text-[#334155] dark:text-[#E0E7FF]">No users found</p><p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Invite a teammate to give them access to KAVACH.</p></div>
          )
        ) : (
          data.invitations.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#EEF2FF] text-[10px] uppercase tracking-[0.1em] text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]">
                  <tr><th className="px-5 py-3 font-bold">Invited user</th><th className="px-4 py-3 font-bold">Role</th><th className="px-4 py-3 font-bold">Permissions</th><th className="px-4 py-3 font-bold">Expires</th><th className="px-4 py-3 text-right font-bold">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                  {data.invitations.map((invite) => (
                    <tr key={invite.id} className="transition-colors hover:bg-[#EEF2FF] dark:hover:bg-[#1e293b]">
                      <td className="px-5 py-3.5"><span className="block font-semibold text-[#1E293B] dark:text-[#E0E7FF]">{invite.name}</span><span className="mt-0.5 block text-xs text-[#64748B] dark:text-[#94A3B8]">{invite.email}</span></td>
                      <td className="px-4 py-3.5"><span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#475569] dark:bg-[#334155] dark:text-[#CBD5E1]">{invite.role}</span></td>
                      <td className="px-4 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{invite.permissions.length} assigned</td>
                      <td className="whitespace-nowrap px-4 py-3.5"><span className={`text-xs ${invite.expired ? "font-semibold text-[#B54738]" : "text-[#64748B] dark:text-[#94A3B8]"}`}>{invite.expired ? "Expired" : formatDate(invite.expiresAt)}</span></td>
                      <td className="px-4 py-3.5 text-right"><button type="button" disabled={busyInviteId === invite.id} onClick={() => void cancelInvite(invite)} className="kj-focus-ring rounded-lg px-3 py-1.5 text-xs font-semibold text-[#A13D32] transition hover:bg-[#FFF1EF] disabled:opacity-50 dark:text-[#F2A7A0] dark:hover:bg-[#382723]">{busyInviteId === invite.id ? "Cancelling…" : "Cancel invite"}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-12 text-center"><p className="text-sm font-semibold text-[#334155] dark:text-[#E0E7FF]">No pending invitations</p><p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Invitations will appear here until accepted or expired.</p></div>
          )
        )}
      </section>

      {dialogOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#0F172A]/35 p-3 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true" aria-labelledby="invite-user-title" onMouseDown={(event) => { if (event.currentTarget === event.target && !saving) setDialogOpen(false); }}>
          <form onSubmit={(event) => void submitUser(event)} className="my-auto max-h-[calc(100dvh-24px)] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-[0_24px_80px_rgba(15,30,23,0.22)] dark:bg-[#1E293B] sm:max-h-[calc(100dvh-40px)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">Team access</p><h2 id="invite-user-title" className="mt-1 text-xl font-bold text-[#1E293B] dark:text-[#EEF2FF]">{direct ? "Add a user" : "Invite a user"}</h2><p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]"> {direct ? "Set the initial password. The first sign-in uses the password only." : "We will email a one-time link so they can set their password."}</p></div>
              <button type="button" onClick={() => setDialogOpen(false)} aria-label="Close user form" disabled={saving} className="kj-focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#EEF2FF] disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"><Icon name="close" className="h-4 w-4" /></button>
            </div>

            {error && <p role="alert" className="mt-5 rounded-xl bg-[#FFF4F1] px-4 py-3 text-sm text-[#9A3B2E] dark:bg-[#382723] dark:text-[#F2A7A0]">{error}</p>}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Full name
                <input required minLength={2} maxLength={100} autoComplete="name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="kj-focus-ring mt-1.5 h-10 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#1E293B] ring-1 ring-[#E2E8F0] focus:bg-white dark:bg-[#1E293B] dark:text-[#EEF2FF] dark:ring-[#475569]" />
              </label>
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Work email
                <input required type="email" maxLength={254} autoComplete="email" value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} className="kj-focus-ring mt-1.5 h-10 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#1E293B] ring-1 ring-[#E2E8F0] focus:bg-white dark:bg-[#1E293B] dark:text-[#EEF2FF] dark:ring-[#475569]" />
              </label>
              {direct && (
                <label className="block text-xs font-semibold text-[#475569] sm:col-span-2 dark:text-[#CBD5E1]">Initial password
                  <input type="password" required minLength={12} maxLength={72} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)}
                    className="kj-focus-ring mt-1.5 h-10 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal ring-1 ring-[#E2E8F0] dark:bg-[#1E293B] dark:ring-[#475569]" />
                  <span className="mt-1 block font-normal text-slate-500 dark:text-slate-400">Use at least 12 characters.</span>
                </label>
              )}
              <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] sm:col-span-2">Role
                <select value={draft.role} onChange={(event) => updateRole(event.target.value as UserRole)} className="kj-focus-ring mt-1.5 h-10 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#1E293B] ring-1 ring-[#E2E8F0] dark:bg-[#1E293B] dark:text-[#EEF2FF] dark:ring-[#475569]">
                  {assignableRoles.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
              </label>
              {draft.role === "Supplier" && (
                <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] sm:col-span-2">Supplier name
                  <input required minLength={2} maxLength={200} value={draft.supplierName} onChange={(event) => setDraft((current) => ({ ...current, supplierName: event.target.value }))} placeholder="Enter the supplier name exactly as it appears in product records" className="kj-focus-ring mt-1.5 h-10 w-full rounded-lg bg-[#FAFCFA] px-3 text-sm font-normal text-[#1E293B] ring-1 ring-[#E2E8F0] focus:bg-white dark:bg-[#1E293B] dark:text-[#EEF2FF] dark:ring-[#475569]" />
                </label>
              )}
            </div>

            <div className="mt-5 rounded-xl bg-[#EEF2FF] p-3.5 dark:bg-[#1E293B]">
              <p className="text-xs font-semibold text-[#334155] dark:text-[#E0E7FF]">{draft.role}</p>
              <p className="mt-1 text-xs leading-5 text-[#64748B] dark:text-[#94A3B8]">{ROLE_DEFAULT_PERMISSIONS[draft.role].map((permission) => PERMISSION_DETAILS[permission].label).join(" · ")}</p>
            </div>

            <fieldset className="mt-5">
              <legend className="text-sm font-bold text-[#1E293B] dark:text-[#E0E7FF]">Permissions</legend>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">Choose the areas this user can access. Manage access includes view access.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {permissionGroups.map((group) => (
                  <div key={group} className="rounded-xl bg-white p-3.5 shadow-[0_2px_8px_rgba(23,43,36,0.06)] dark:bg-[#1E293B]">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">{group}</h3>
                    <div className="mt-2.5 space-y-3">
                      {assignablePermissions.filter((permission) => PERMISSION_DETAILS[permission].group === group).map((permission) => {
                        const locked = permission === "dashboard.view" || draft.role === "Super Admin";
                        return (
                          <label key={permission} className={`flex items-start gap-2.5 ${locked ? "cursor-not-allowed opacity-75" : "cursor-pointer"}`}>
                            <input type="checkbox" checked={draft.permissions.includes(permission)} disabled={locked} onChange={(event) => updatePermission(permission, event.target.checked)} className="mt-0.5 h-4 w-4 rounded accent-[#4f46e5]" />
                            <span><span className="block text-xs font-semibold text-[#334155] dark:text-[#E0E7FF]">{PERMISSION_DETAILS[permission].label}</span><span className="mt-0.5 block text-[11px] leading-4 text-[#64748B] dark:text-[#94A3B8]">{PERMISSION_DETAILS[permission].description}</span></span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" disabled={saving} onClick={() => setDialogOpen(false)} className="kj-focus-ring min-h-10 rounded-lg px-4 text-sm font-semibold text-[#475569] hover:bg-[#EEF2FF] disabled:opacity-50 dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]">Cancel</button>
              <button type="submit" disabled={saving} className="kj-focus-ring min-h-10 rounded-lg bg-[#4f46e5] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-wait disabled:opacity-60">{direct ? (saving ? "Adding user..." : "Add user") : (saving ? "Sending invite..." : "Send invitation")}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
