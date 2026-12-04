"use client";

import type { UrepTarget } from "@/lib/urep-targets";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import Icon from "@/components/dashboard/Icon";
import PostAuditCheck, { type PostAuditPlantData } from "@/components/dashboard/PostAuditCheck";
import {
  PIBO_CERTIFICATE_TYPES,
  type PiboAddressData,
  type PiboBasicInfo,
  type PiboConsentData,
  type PiboDocumentsData,
} from "@/config/pibo-registration";

export interface PiboAuditReviewData {
  registrationId: string;
  basicInfo: PiboBasicInfo;
  address: PiboAddressData | null;
  documents: PiboDocumentsData;
  consents: PiboConsentData | null;
  postAuditPlants: PostAuditPlantData[];
  status: "draft" | "submitted";
}

type ReviewTab = "basic" | "address" | "documents" | "consents";
type AuditStage = "pre-audit" | "onsite" | "post-audit";

const REVIEW_TABS: ReadonlyArray<{ id: ReviewTab; label: string }> = [
  { id: "basic", label: "Client Basic Info" },
  { id: "address", label: "Address" },
  { id: "documents", label: "Documents" },
  { id: "consents", label: "CTE & CTO/CCA Details" },
];

const AUDIT_STAGES: ReadonlyArray<{ id: AuditStage; label: string }> = [
  { id: "pre-audit", label: "Pre-Audit Check" },
  { id: "onsite", label: "Onsite Audit" },
  { id: "post-audit", label: "Post Audit Check" },
];

function Value({ children }: { children?: ReactNode }) {
  return <span className="font-medium text-[#1E293B] dark:text-[#E2E8F0]">{children || "N/A"}</span>;
}

function Detail({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 sm:grid-cols-[145px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-[#667085] dark:text-[#94A3B8]">{label}</dt>
      <dd className="min-w-0 break-words"><Value>{children}</Value></dd>
    </div>
  );
}

function ReviewSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(23,43,36,0.04)] dark:border-[#334155] dark:bg-[#1e293b]">
      <header className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#FAFCFA] px-4 py-3.5 sm:px-5 dark:border-[#334155] dark:bg-[#1E293B]">
        <h3 className="text-sm font-semibold text-[#334155] dark:text-[#E2E8F0]">{title}</h3>
        <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4f46e5] dark:border-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]">
          Read only
        </span>
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function AddressBlock({ title, value }: { title: string; value: PiboAddressData["registered"] }) {
  const formatted = [value.line1, value.line2, value.line3, value.city, value.state, value.postalCode]
    .filter(Boolean)
    .join(", ");
  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFCFA] p-4 dark:border-[#334155] dark:bg-[#171c2c]">
      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:text-[#94A3B8]">{title}</p>
      <p className="mt-2 text-sm leading-6 text-[#1E293B] dark:text-[#E2E8F0]">{formatted || "N/A"}</p>
    </div>
  );
}

function FileLink({ registrationId, documentKey, fileId, fileName }: { registrationId: string; documentKey: string; fileId: string; fileName?: string }) {
  if (!fileId) return <span className="text-[#98A2B3]">Not uploaded</span>;
  const href = `/api/pibo-registrations/${encodeURIComponent(registrationId)}/files/${encodeURIComponent(documentKey)}?fileId=${encodeURIComponent(fileId)}`;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="kj-focus-ring inline-flex max-w-full items-center gap-1.5 rounded text-[#4f46e5] hover:underline dark:text-[#A5B4FC]">
      <Icon name="paper" className="h-4 w-4 shrink-0" />
      <span className="truncate">{fileName || "View document"}</span>
    </a>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#FAFCFA] px-4 py-8 text-center text-sm text-[#667085] dark:border-[#334155] dark:bg-[#171c2c] dark:text-[#94A3B8]">{children}</p>;
}

function ConsentTable({ title, rows, kind, registrationId }: {
  title: string;
  rows: NonNullable<PiboConsentData>["cteDetails"] | NonNullable<PiboConsentData>["ctoDetails"];
  kind: "cte" | "cto";
  registrationId: string;
}) {
  return (
    <div>
      <h4 className="mb-2.5 text-sm font-semibold text-[#344054] dark:text-[#E2E8F0]">{title}</h4>
      {rows.length === 0 ? <EmptyState>No details were added.</EmptyState> : (
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#334155]">
          <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
            <thead className="bg-[#F1F5F9] text-[10px] uppercase tracking-[0.05em] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]">
              <tr>
                <th className="px-3 py-3">Plant</th><th className="px-3 py-3">Consent No.</th><th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Issue Date</th><th className="px-3 py-3">Valid Upto</th><th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Factory Head</th><th className="px-3 py-3">Contact Person</th><th className="px-3 py-3">Document</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
              {rows.map((row) => {
                const consentNumber = "consentNumber" in row ? row.consentNumber : row.consentOrderNumber;
                return (
                  <tr key={row.id} className="align-top text-[#475467] dark:text-[#CBD5E1]">
                    <td className="px-3 py-3 font-medium text-[#1E293B] dark:text-[#E2E8F0]">{row.plantName || "N/A"}</td>
                    <td className="px-3 py-3">{consentNumber || "N/A"}</td><td className="px-3 py-3">{row.category || "N/A"}</td>
                    <td className="px-3 py-3">{row.issueDate || "N/A"}</td><td className="px-3 py-3">{row.validUpto || "N/A"}</td>
                    <td className="max-w-[190px] px-3 py-3">{row.plantLocation || "N/A"}</td>
                    <td className="px-3 py-3"><p>{row.factoryHead.name || "N/A"}</p><p className="mt-1 text-[11px] text-[#64748B]">{row.factoryHead.phone || row.factoryHead.email}</p></td>
                    <td className="px-3 py-3"><p>{row.contactPerson.name || "N/A"}</p><p className="mt-1 text-[11px] text-[#64748B]">{row.contactPerson.phone || row.contactPerson.email}</p></td>
                    <td className="max-w-[180px] px-3 py-3"><FileLink registrationId={registrationId} documentKey={`${kind}-${row.id}`} fileId={row.fileId} fileName={row.fileName} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function PiboAuditReview({
  data,
  submittedNow,
  canManage,
  initialStage = "pre-audit",
  preAuditOnly = false,
  urepTargets = [],
  canEditTargets = false,
}: {
  data: PiboAuditReviewData;
  submittedNow: boolean;
  canManage: boolean;
  initialStage?: AuditStage;
  preAuditOnly?: boolean;
  urepTargets?: UrepTarget[];
  canEditTargets?: boolean;
}) {
  const [activeStage, setActiveStage] = useState<AuditStage>(preAuditOnly ? "pre-audit" : initialStage);
  const [targets, setTargets] = useState(urepTargets);
  const [activeTab, setActiveTab] = useState<ReviewTab>("basic");
  const { basicInfo, address, documents, consents } = data;
  const onsitePlants = Array.from(
    [...(consents?.cteDetails ?? []), ...(consents?.ctoDetails ?? [])]
      .filter((plant) => plant.plantName.trim())
      .reduce((map, plant) => {
        const key = plant.plantName.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            id: plant.id,
            name: plant.plantName.trim(),
            location: plant.plantLocation.trim(),
            address: plant.plantAddress.trim(),
          });
        }
        return map;
      }, new Map<string, { id: string; name: string; location: string; address: string }>())
      .values(),
  );

  return (
    <div>
      {submittedNow && (
        <div role="status" className="mb-5 flex items-start gap-2 rounded-lg border border-[#E0E7FF] bg-[#EEF2FF] px-4 py-3 text-sm text-[#4f46e5] dark:border-[#4338CA] dark:bg-[#1E293B] dark:text-[#A5B4FC]">
          <Icon name="check-circle" className="mt-0.5 h-4 w-4 shrink-0" />
          Client submitted successfully for Pre-Audit Check.
        </div>
      )}

      {!preAuditOnly && <div role="tablist" aria-label="Audit stages" className="grid grid-cols-3 gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-[0_2px_8px_rgba(23,43,36,0.06)] dark:border-[#334155] dark:bg-[#1e293b]">
        {AUDIT_STAGES.map((stage, index) => (
          <button
            key={stage.id}
            type="button"
            role="tab"
            aria-selected={activeStage === stage.id}
            onClick={() => setActiveStage(stage.id)}
            className={`kj-focus-ring group relative flex min-h-12 items-center justify-center rounded-lg px-1.5 py-2 text-center text-[11px] font-semibold leading-4 transition sm:min-h-14 sm:px-4 sm:text-base ${activeStage === stage.id ? "bg-[#EEF2FF] text-[#4F46E5] shadow-sm ring-1 ring-inset ring-[#C7D2FE] dark:bg-[#334155] dark:text-[#C7D2FE] dark:ring-[#4F46E5]" : "text-[#475467] hover:bg-[#F1F5F9] hover:text-[#4f46e5] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] dark:hover:text-[#A5B4FC]"}`}
          >
            <span className={`mr-1.5 hidden h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold sm:inline-flex ${activeStage === stage.id ? "bg-[#4f46e5] text-white dark:bg-[#A5B4FC] dark:text-[#1E293B]" : "bg-[#F1F5F9] text-[#667085] dark:bg-[#334155] dark:text-[#CBD5E1]"}`}>
              {index + 1}
            </span>
            <span>{stage.label}</span>
            {activeStage === stage.id && <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-[#818CF8]" />}
          </button>
        ))}
      </div>}

      {activeStage === "onsite" ? (
        <section className="mt-5 space-y-3" aria-label="Onsite audit plants">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1E293B] dark:text-[#E2E8F0]">Select a plant for onsite audit</h2>
              <p className="mt-1 text-sm text-[#667085] dark:text-[#94A3B8]">Start the onsite audit for one of the client&apos;s registered plants.</p>
            </div>
            <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{onsitePlants.length} {onsitePlants.length === 1 ? "plant" : "plants"}</span>
          </div>

          {onsitePlants.length ? onsitePlants.map((plant) => {
            return (
              <article key={plant.id} className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(23,43,36,0.05)] motion-safe:animate-[kavach-audit-enter_320ms_ease-out_both] dark:border-[#334155] dark:bg-[#1e293b]">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#FFF5E8] text-[#D96520] dark:bg-[#443126] dark:text-[#F0A276]">
                      <Icon name="factory" className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{plant.name}</h3>
                      <p className="mt-0.5 truncate text-xs text-[#667085] dark:text-[#94A3B8]">{plant.location || plant.address || "Plant Unit"}</p>
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/plastic-waste/audit/${encodeURIComponent(data.registrationId)}/onsite/${encodeURIComponent(plant.id)}`}
                    className="kj-focus-ring group inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#4f46e5] bg-white px-5 text-sm font-semibold text-[#4f46e5] shadow-sm transition-colors hover:bg-[#EEF2FF] sm:w-auto dark:bg-[#1e293b] dark:text-[#A5B4FC] dark:hover:bg-[#334155]"
                  >
                    <Icon name="check-circle" className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5" />
                    Start Audit
                    <Icon name="arrow" className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1" />
                  </Link>
                </div>
              </article>
            );
          }) : (
            <EmptyState>No plant details are available. Add CTE or CTO/CCA plant details before starting an onsite audit.</EmptyState>
          )}
        </section>
      ) : activeStage === "post-audit" ? (
        <PostAuditCheck registrationId={data.registrationId} plants={data.postAuditPlants} canManage={canManage}
          financialYear={basicInfo.financialYear} urepTargets={targets} canEditTargets={canEditTargets}
          onTargetSaved={(target) => setTargets((previous) => previous.map((row) =>
            row.category === target.category && row.year === target.year ? target : row,
          ))} />
      ) : (
      <>
      <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-sm dark:border-[#334155] dark:bg-[#1e293b]">
        <div role="tablist" aria-label="Client read-only details" className="grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
          {REVIEW_TABS.map((tab) => (
            <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}
              className={`kj-focus-ring min-h-10 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${activeTab === tab.id ? "bg-[#4f46e5] text-white shadow-sm" : "text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4f46e5] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] dark:hover:text-[#A5B4FC]"}`}
            >{tab.label}</button>
          ))}
        </div>
      </div>

      <div className="mt-4" role="tabpanel">
        {activeTab === "basic" && (
          <ReviewSection title="Client Basic Information">
            <dl className="grid gap-x-10 gap-y-4 text-sm lg:grid-cols-2">
              <Detail label="Client Legal Name">{basicInfo.legalName}</Detail><Detail label="Trade Name">{basicInfo.tradeName}</Detail>
              <Detail label="Company Group">{basicInfo.companyGroupName}</Detail><Detail label="Company Type">{basicInfo.companyType}</Detail>
              <Detail label="Financial Year">{basicInfo.financialYear}</Detail><Detail label="PIBO Category">{basicInfo.piboCategory}</Detail>
            </dl>
            <div className="my-5 border-t border-[#E2E8F0] dark:border-[#334155]" />
            <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5] dark:text-[#A5B4FC]">Authorised Person Details</h4>
            <dl className="grid gap-x-10 gap-y-4 text-sm lg:grid-cols-2"><Detail label="Name">{basicInfo.authorisedName}</Detail><Detail label="Contact Number">{basicInfo.authorisedPhone}</Detail><Detail label="Email">{basicInfo.authorisedEmail}</Detail></dl>
            <div className="my-5 border-t border-[#E2E8F0] dark:border-[#334155]" />
            <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-[#4f46e5] dark:text-[#A5B4FC]">Coordinating Person Details</h4>
            <dl className="grid gap-x-10 gap-y-4 text-sm lg:grid-cols-2"><Detail label="Name">{basicInfo.coordinatingName}</Detail><Detail label="Contact Number">{basicInfo.coordinatingPhone}</Detail><Detail label="Email">{basicInfo.coordinatingEmail}</Detail></dl>
          </ReviewSection>
        )}

        {activeTab === "address" && (
          <ReviewSection title="Company Address Details">
            {address ? <div className="grid gap-4 lg:grid-cols-2"><AddressBlock title="Registered Address" value={address.registered} /><AddressBlock title="Communication Address" value={address.communication} /></div> : <EmptyState>No address details were saved.</EmptyState>}
          </ReviewSection>
        )}

        {activeTab === "documents" && (
          <div className="space-y-4">
            <ReviewSection title="Company Documents">
              <div className="divide-y divide-[#E2E8F0] text-sm dark:divide-[#334155]">
                {PIBO_CERTIFICATE_TYPES.map((certificate) => {
                  const record = documents.certificates.find((item) => item.type === certificate.id);
                  return <div key={certificate.id} className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[220px_1fr_1fr]"><span className="font-medium text-[#344054] dark:text-[#E2E8F0]">{certificate.label}</span><span className="text-[#667085] dark:text-[#94A3B8]">{record?.certificateNumber || "No certificate number"}</span>{record ? <FileLink registrationId={data.registrationId} documentKey={certificate.id} fileId={record.fileId} fileName={record.fileName} /> : <span className="text-[#98A2B3]">Not uploaded</span>}</div>;
                })}
              </div>
            </ReviewSection>
            <ReviewSection title="MSME Details">
              {documents.msmeDetails.length === 0 ? <EmptyState>No MSME details were added.</EmptyState> : <div className="grid gap-3 md:grid-cols-2">{documents.msmeDetails.map((row) => <div key={row.id} className="rounded-lg border border-[#E2E8F0] p-4 text-sm dark:border-[#334155]"><p className="font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{row.udyamNumber || "MSME record"}</p><p className="mt-1 text-[#667085] dark:text-[#94A3B8]">{[row.year, row.status, row.majorActivity].filter(Boolean).join(" · ") || "N/A"}</p><div className="mt-3"><FileLink registrationId={data.registrationId} documentKey={`msme-${row.id}`} fileId={row.fileId} fileName={row.fileName} /></div></div>)}</div>}
            </ReviewSection>
          </div>
        )}

        {activeTab === "consents" && (
          <ReviewSection title="CTE & CTO/CCA Details">
            {consents ? <div className="space-y-6"><ConsentTable title="CTE Details" rows={consents.cteDetails} kind="cte" registrationId={data.registrationId} /><ConsentTable title="CTO/CCA Details" rows={consents.ctoDetails} kind="cto" registrationId={data.registrationId} /><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-lg bg-[#F1F5F9] p-4 dark:bg-[#171c2c]"><p className="text-xs text-[#667085]">Plant locations</p><p className="mt-1 text-xl font-bold text-[#1E293B] dark:text-[#E2E8F0]">{consents.numberOfPlantLocations}</p></div><div className="rounded-lg bg-[#F1F5F9] p-4 dark:bg-[#171c2c]"><p className="text-xs text-[#667085]">CTE products</p><p className="mt-1 text-xl font-bold text-[#1E293B] dark:text-[#E2E8F0]">{consents.cteProductionCapacity.length}</p></div><div className="rounded-lg bg-[#F1F5F9] p-4 dark:bg-[#171c2c]"><p className="text-xs text-[#667085]">CTO/CCA products</p><p className="mt-1 text-xl font-bold text-[#1E293B] dark:text-[#E2E8F0]">{consents.ctoProducts.length}</p></div></div><div><h4 className="mb-2 text-sm font-semibold text-[#344054] dark:text-[#E2E8F0]">Regulations Covered</h4><div className="flex flex-wrap gap-2">{consents.regulationsCovered.length ? consents.regulationsCovered.map((item) => <span key={item} className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1.5 text-xs font-medium text-[#4f46e5] dark:border-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]">{item}</span>) : <span className="text-sm text-[#98A2B3]">None selected</span>}</div></div></div> : <EmptyState>No CTE or CTO/CCA details were saved.</EmptyState>}
          </ReviewSection>
        )}
      </div>
      </>
      )}
    </div>
  );
}
