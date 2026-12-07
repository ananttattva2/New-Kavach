"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Modal, Popconfirm } from "antd";
import { useMemo, useState } from "react";
import { LuClipboardCheck, LuSquarePen, LuTrash2 } from "react-icons/lu";
import Icon from "@/components/dashboard/Icon";

export interface PlasticWasteClientSummary {
  id: string;
  companyGroup: string;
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

const selectButton = "kj-focus-ring inline-flex min-h-10 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 px-3 text-sm font-medium text-orange-800 hover:bg-orange-100 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200";
const iconButton = "kj-focus-ring grid size-11 shrink-0 place-items-center rounded-xl disabled:opacity-40";
const closeButton = "kj-focus-ring rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700";
const modalClasses = {
  container: "dark:!bg-slate-800 dark:!text-slate-100",
  header: "dark:!bg-slate-800",
  title: "dark:!text-slate-100",
};

export default function PlasticWasteClientList({
  clients,
  canManage,
  canViewAudit,
}: {
  clients: PlasticWasteClientSummary[];
  canManage: boolean;
  canViewAudit: boolean;
}) {
  const router = useRouter();
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [auditRecord, setAuditRecord] = useState<PlasticWasteClientSummary | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [deleteError, setDeleteError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "submitted" | "draft">("all");
  const activeClients = useMemo(() => clients.filter((client) => !deletedIds.includes(client.id)), [clients, deletedIds]);
  const submittedCount = activeClients.filter((client) => client.status === "submitted").length;
  const draftCount = activeClients.length - submittedCount;
  const companies = useMemo(() => {
    const groups = new Map<string, PlasticWasteClientSummary[]>();
    for (const client of activeClients) {
      const records = groups.get(client.companyGroup);
      if (records) records.push(client);
      else groups.set(client.companyGroup, [client]);
    }
    return groups;
  }, [activeClients]);
  const normalizedQuery = query.trim().toLowerCase();
  const visibleCompanies = Array.from(companies.values()).flatMap((records) => {
    const matchingRecord = records.find((client) =>
      (status === "all" || client.status === status)
      && [client.legalName, client.tradeName, client.contactName, client.contactEmail, client.state, client.entityType]
        .some((value) => value?.toLowerCase().includes(normalizedQuery)),
    );
    return matchingRecord ? [{ client: matchingRecord, recordCount: records.length }] : [];
  });
  const selectedRecords = selectedGroup ? companies.get(selectedGroup) : undefined;

  function openYears(companyGroup: string) {
    setDeleteError("");
    setSelectedGroup(companyGroup);
  }

  async function deleteRecord(id: string) {
    setDeletingId(id);
    setDeleteError("");
    try {
      const response = await fetch(`/api/pibo-registrations/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error ?? "Could not delete this financial year record.");
      }
      setDeletedIds((current) => [...current, id]);
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete this financial year record.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_8px_26px_rgba(23,43,36,0.05)] dark:border-[#334155] dark:bg-[#1e293b] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]"><Icon name="recycle" className="h-5 w-5" /></span>
            <div className="min-w-0"><h2 className="text-xl font-bold tracking-[-0.025em] text-[#1E293B] dark:text-[#EEF2FF]">Plastic Waste Clients</h2><p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Select a financial year to manage a client record or open its audit.</p></div>
          </div>
          {canManage && <Link href="/dashboard/add-client" className="kj-focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#4f46e5] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA]"><span aria-hidden="true" className="text-lg leading-none">+</span> Add Client</Link>}
        </div>
        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#EEF2FF] px-4 py-3 dark:border-[#334155] dark:bg-[#171c2c]"><dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">Total records</dt><dd className="mt-1 text-2xl font-bold text-[#1E293B] dark:text-[#E2E8F0]">{activeClients.length}</dd></div>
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

      {visibleCompanies.length === 0 ? (
        <section className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center dark:border-[#475569] dark:bg-[#1e293b]"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#EEF2FF] text-[#4f46e5] dark:bg-[#334155] dark:text-[#A5B4FC]"><Icon name="clients" className="h-5 w-5" /></span><h3 className="mt-4 font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{activeClients.length ? "No clients match the filters" : "No Plastic Waste clients yet"}</h3><p className="mt-1 text-sm text-[#667085] dark:text-[#94A3B8]">{activeClients.length ? "Try a different search or status." : "Add the first client to begin the registration process."}</p>{!activeClients.length && canManage && <Link href="/dashboard/add-client" className="kj-focus-ring mt-5 inline-flex min-h-10 items-center rounded-lg bg-[#4f46e5] px-4 text-sm font-semibold text-white hover:bg-[#4338CA]">Add Client</Link>}</section>
      ) : (
        <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm dark:border-[#334155] dark:bg-[#1e293b]">
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead className="bg-[#F1F5F9] text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:bg-[#1E293B] dark:text-[#CBD5E1]"><tr><th className="px-5 py-3.5">Company</th><th className="px-4 py-3.5">Entity Type</th><th className="px-4 py-3.5">Financial Year</th><th className="px-4 py-3.5">Contact Person</th><th className="px-4 py-3.5">State</th><th className="px-4 py-3.5">Status</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {visibleCompanies.map(({ client, recordCount }) => (
                  <tr key={client.companyGroup} className="text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{client.legalName}</p>
                      {client.tradeName && <p className="mt-1 text-xs">{client.tradeName}</p>}
                    </td>
                    <td className="px-4 py-4">{client.entityType || "—"}</td>
                    <td className="px-4 py-4">
                      <p>{client.financialYear || "—"}</p>
                      {recordCount > 1 && <p className="mt-1 text-xs">{recordCount} FY records</p>}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium">{client.contactName || "—"}</p>
                      <p className="mt-1 text-xs">{client.contactEmail || client.contactPhone || "—"}</p>
                    </td>
                    <td className="px-4 py-4">{client.state || "—"}</td>
                    <td className="px-4 py-4"><StatusBadge status={client.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <button type="button" aria-haspopup="dialog" aria-label={`Select FY for ${client.legalName}`} className={selectButton} onClick={() => openYears(client.companyGroup)}>Select FY</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-700">
            {visibleCompanies.map(({ client, recordCount }) => (
              <article key={client.companyGroup} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">{client.legalName}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">{client.tradeName || client.entityType}</p>
                  </div>
                  <StatusBadge status={client.status} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-700 dark:text-slate-200">
                  <div><dt className="text-xs text-slate-500">Contact</dt><dd>{client.contactName || "—"}</dd></div>
                  <div><dt className="text-xs text-slate-500">State</dt><dd>{client.state || "—"}</dd></div>
                  <div><dt className="text-xs text-slate-500">Financial year</dt><dd>{client.financialYear || "—"}</dd></div>
                  <div><dt className="text-xs text-slate-500">FY records</dt><dd>{recordCount}</dd></div>
                </dl>
                <button type="button" aria-haspopup="dialog" aria-label={`Select FY for ${client.legalName}`} className={`${selectButton} mt-4 w-full`} onClick={() => openYears(client.companyGroup)}>Select FY</button>
              </article>
            ))}
          </div>
        </section>
      )}

      <Modal
        open={Boolean(selectedRecords)}
        title={<span className="block pr-20 text-xl font-semibold">{selectedRecords?.[0].legalName}</span>}
        onCancel={() => {
          if (!deletingId && !auditRecord) setSelectedGroup(null);
        }}
        closable={false}
        keyboard={!deletingId && !auditRecord}
        mask={{ closable: !deletingId && !auditRecord }}
        footer={null}
        centered
        width={1000}
        classNames={modalClasses}
      >
        <button type="button" disabled={Boolean(deletingId)} onClick={() => setSelectedGroup(null)} className={`${closeButton} absolute right-6 top-5`}>Close</button>
        <p className="mb-5 border-b border-slate-100 pb-5 pr-20 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">Select the financial year record you want to edit or audit.</p>
        {deleteError && <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-300">{deleteError}</p>}
        <div className="max-h-[60dvh] space-y-4 overflow-y-auto pb-1">
          {selectedRecords?.map((record) => {
            const id = encodeURIComponent(record.id);
            const year = record.financialYear || "Year unavailable";
            return (
              <article key={record.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
                <div className="min-w-0 flex-1 basis-60">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">{year}</span>
                    {record.status === "submitted" ? (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-200">Audit</span>
                    ) : <StatusBadge status={record.status} />}
                    {record.entityType && <span className="rounded-full bg-violet-50 px-3 py-1 text-violet-700 dark:bg-violet-950 dark:text-violet-200">{record.entityType}</span>}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Contact</dt><dd>{record.contactName || "—"}</dd></div>
                    <div><dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">State</dt><dd>{record.state || "—"}</dd></div>
                  </dl>
                </div>
                <div className="flex gap-2">
                  {canManage && (
                    <Link href={`/dashboard/plastic-waste/add-client/pibo?registrationId=${id}`} aria-label={`Edit ${year}`} title="Edit client data" className={`${iconButton} bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-200`}>
                      <LuSquarePen aria-hidden="true" className="size-5" />
                    </Link>
                  )}
                  {canViewAudit && (
                    <button type="button" aria-haspopup="dialog" disabled={Boolean(deletingId)} onClick={() => setAuditRecord(record)} aria-label={`Open Audit for ${year}`} title="Open Audit" className={`${iconButton} bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-200`}>
                      <LuClipboardCheck aria-hidden="true" className="size-5" />
                    </button>
                  )}
                  {canManage && (
                    <Popconfirm
                      title={`Delete ${year}?`}
                      description="This permanently deletes this registration, its audit data, and uploaded files."
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => deleteRecord(record.id)}
                      disabled={Boolean(deletingId)}
                    >
                      <button type="button" disabled={Boolean(deletingId)} aria-label={`Delete ${year}`} title="Delete" className={`${iconButton} bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950 dark:text-red-200`}>
                        <LuTrash2 aria-hidden="true" className="size-5" />
                      </button>
                    </Popconfirm>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </Modal>
      <Modal
        open={auditRecord !== null}
        onCancel={() => setAuditRecord(null)}
        title={<span className="text-xl font-semibold">Confirm Financial Year</span>}
        closable={false}
        footer={null}
        centered
        width={580}
        zIndex={1100}
        classNames={modalClasses}
      >
        {auditRecord && (
          <>
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
              {auditRecord.financialYear
                ? <>You have selected <strong>{auditRecord.financialYear}</strong> for <strong>{auditRecord.legalName}</strong>. Do you want to continue?</>
                : <>Do you want to open the onsite audit for <strong>{auditRecord.legalName}</strong>?</>}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className={closeButton} onClick={() => setAuditRecord(null)}>Cancel</button>
              <Button
                type="primary"
                size="large"
                onClick={() => {
                  router.push(`/dashboard/plastic-waste/audit/${encodeURIComponent(auditRecord.id)}?stage=onsite`);
                  setAuditRecord(null);
                  setSelectedGroup(null);
                }}
              >
                Continue
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
