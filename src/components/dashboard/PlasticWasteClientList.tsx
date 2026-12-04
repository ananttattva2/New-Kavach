"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Icon from "@/components/dashboard/Icon";

export interface PlasticWasteClientSummary {
  id: string;
  legalName: string;
  tradeName: string;
  entityType: string;
  financialYear: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  state: string;
  status: "draft" | "submitted";
  updatedDate: string;
}

function StatusBadge({ status }: { status: PlasticWasteClientSummary["status"] }) {
  return status === "submitted" ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5] dark:border-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]">
      <Icon name="check-circle" className="h-3 w-3" /> Submitted
    </span>
  ) : (
    <span className="rounded-full border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#64748B] dark:border-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]">Draft</span>
  );
}

function clientHref(client: PlasticWasteClientSummary) {
  return client.status === "submitted"
    ? `/dashboard/plastic-waste/audit/${encodeURIComponent(client.id)}`
    : `/dashboard/plastic-waste/add-client/pibo?registrationId=${encodeURIComponent(client.id)}`;
}

function canOpenClient(client: PlasticWasteClientSummary, canManage: boolean, canViewAudit: boolean) {
  return client.status === "submitted" ? canViewAudit : canManage;
}

export default function PlasticWasteClientList({
  clients,
  canManage,
  canViewAudit,
}: {
  clients: PlasticWasteClientSummary[];
  canManage: boolean;
  canViewAudit: boolean;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "submitted" | "draft">("all");
  const submittedCount = clients.filter((client) => client.status === "submitted").length;
  const draftCount = clients.length - submittedCount;
  const visibleClients = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return clients.filter((client) => {
      if (status !== "all" && client.status !== status) return false;
      if (!normalizedQuery) return true;
      return [client.legalName, client.tradeName, client.contactName, client.contactEmail, client.state, client.entityType]
        .some((value) => value.toLowerCase().includes(normalizedQuery));
    });
  }, [clients, query, status]);
  const restrictedCount = visibleClients.filter((client) => !canOpenClient(client, canManage, canViewAudit)).length;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_8px_26px_rgba(23,43,36,0.05)] dark:border-[#334155] dark:bg-[#1e293b] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]"><Icon name="recycle" className="h-5 w-5" /></span>
            <div className="min-w-0"><h2 className="text-xl font-bold tracking-[-0.025em] text-[#1E293B] dark:text-[#EEF2FF]">Plastic Waste Clients</h2><p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">View submitted clients and continue draft registrations.</p></div>
          </div>
          {canManage && <Link href="/dashboard/add-client" className="kj-focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#4f46e5] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA]"><span aria-hidden="true" className="text-lg leading-none">+</span> Add Client</Link>}
        </div>
        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#EEF2FF] px-4 py-3 dark:border-[#334155] dark:bg-[#171c2c]"><dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">Total clients</dt><dd className="mt-1 text-2xl font-bold text-[#1E293B] dark:text-[#E2E8F0]">{clients.length}</dd></div>
          <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-3 dark:border-[#4F46E5] dark:bg-[#334155]"><dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#4F46E5] dark:text-[#A5B4FC]">Submitted</dt><dd className="mt-1 text-2xl font-bold text-[#4F46E5] dark:text-[#A5B4FC]">{submittedCount}</dd></div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 dark:border-[#334155] dark:bg-[#1e293b]"><dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">Drafts</dt><dd className="mt-1 text-2xl font-bold text-[#1E293B] dark:text-[#E2E8F0]">{draftCount}</dd></div>
        </dl>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-sm dark:border-[#334155] dark:bg-[#1e293b]">
        <div className="grid gap-3 md:grid-cols-[minmax(240px,1fr)_220px]">
          <label className="relative block"><span className="sr-only">Search clients</span><Icon name="clients" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company, contact, state..." className="kj-focus-ring h-11 w-full rounded-lg border border-[#D0D5DD] bg-white pl-10 pr-3 text-sm text-[#344054] outline-none placeholder:text-[#98A2B3] focus:border-[#4f46e5] dark:border-[#475569] dark:bg-[#171c2c] dark:text-[#E2E8F0]" /></label>
          <label><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="kj-focus-ring h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#344054] outline-none focus:border-[#4f46e5] dark:border-[#475569] dark:bg-[#171c2c] dark:text-[#E2E8F0]"><option value="all">All statuses</option><option value="submitted">Submitted</option><option value="draft">Draft</option></select></label>
        </div>
      </section>

      {restrictedCount > 0 && <p className="rounded-lg bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]">Some visible records are read-only with your current permissions. Contact an administrator to request access.</p>}

      {visibleClients.length === 0 ? (
        <section className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center dark:border-[#475569] dark:bg-[#1e293b]"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#EEF2FF] text-[#4f46e5] dark:bg-[#334155] dark:text-[#A5B4FC]"><Icon name="clients" className="h-5 w-5" /></span><h3 className="mt-4 font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{clients.length ? "No clients match the filters" : "No Plastic Waste clients yet"}</h3><p className="mt-1 text-sm text-[#667085] dark:text-[#94A3B8]">{clients.length ? "Try a different search or status." : "Add the first client to begin the registration process."}</p>{!clients.length && canManage && <Link href="/dashboard/add-client" className="kj-focus-ring mt-5 inline-flex min-h-10 items-center rounded-lg bg-[#4f46e5] px-4 text-sm font-semibold text-white hover:bg-[#4338CA]">Add Client</Link>}</section>
      ) : (
        <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm dark:border-[#334155] dark:bg-[#1e293b]">
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead className="bg-[#F1F5F9] text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:bg-[#1E293B] dark:text-[#CBD5E1]"><tr><th className="px-5 py-3.5">Company</th><th className="px-4 py-3.5">Entity Type</th><th className="px-4 py-3.5">Financial Year</th><th className="px-4 py-3.5">Contact Person</th><th className="px-4 py-3.5">State</th><th className="px-4 py-3.5">Status</th><th className="px-5 py-3.5 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">{visibleClients.map((client) => <tr key={client.id} className="text-sm text-[#475467] transition hover:bg-[#FAFCFA] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"><td className="px-5 py-4"><Link href={clientHref(client)} className="kj-focus-ring rounded font-semibold text-[#1E293B] hover:text-[#4f46e5] hover:underline dark:text-[#E2E8F0] dark:hover:text-[#A5B4FC]">{client.legalName}</Link><p className="mt-1 text-xs text-[#64748B]">{client.tradeName || "—"} · Updated {client.updatedDate}</p></td><td className="px-4 py-4">{client.entityType || "—"}</td><td className="px-4 py-4">{client.financialYear || "—"}</td><td className="px-4 py-4"><p className="font-medium text-[#344054] dark:text-[#E2E8F0]">{client.contactName || "—"}</p><p className="mt-1 text-xs text-[#64748B]">{client.contactEmail || client.contactPhone || "—"}</p></td><td className="px-4 py-4">{client.state || "—"}</td><td className="px-4 py-4"><StatusBadge status={client.status} /></td><td className="px-5 py-4 text-right"><Link href={clientHref(client)} className="kj-focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-3 text-xs font-semibold text-[#4f46e5] transition hover:bg-[#EEF2FF] dark:border-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]">{client.status === "submitted" ? "Open Audit" : "Continue"}<Icon name="arrow" className="h-3.5 w-3.5" /></Link></td></tr>)}</tbody>
            </table>
          </div>
          <div className="divide-y divide-[#E2E8F0] lg:hidden dark:divide-[#334155]">{visibleClients.map((client) => <article key={client.id} className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><Link href={clientHref(client)} className="kj-focus-ring block truncate rounded font-semibold text-[#1E293B] hover:text-[#4f46e5] dark:text-[#E2E8F0]">{client.legalName}</Link><p className="mt-1 truncate text-xs text-[#64748B]">{client.tradeName || client.entityType}</p></div><StatusBadge status={client.status} /></div><dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2"><div><dt className="text-[#64748B]">Contact</dt><dd className="mt-1 font-medium text-[#344054] dark:text-[#E2E8F0]">{client.contactName || "—"}</dd></div><div><dt className="text-[#64748B]">Location</dt><dd className="mt-1 font-medium text-[#344054] dark:text-[#E2E8F0]">{client.state || "—"}</dd></div><div><dt className="text-[#64748B]">Financial Year</dt><dd className="mt-1 font-medium text-[#344054] dark:text-[#E2E8F0]">{client.financialYear || "—"}</dd></div><div><dt className="text-[#64748B]">Updated</dt><dd className="mt-1 font-medium text-[#344054] dark:text-[#E2E8F0]">{client.updatedDate}</dd></div></dl><Link href={clientHref(client)} className="kj-focus-ring mt-4 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#4f46e5] px-3 text-xs font-semibold text-white hover:bg-[#4338CA]">{client.status === "submitted" ? "Open Audit" : "Continue Registration"}<Icon name="arrow" className="h-3.5 w-3.5" /></Link></article>)}</div>
        </section>
      )}
    </div>
  );
}
