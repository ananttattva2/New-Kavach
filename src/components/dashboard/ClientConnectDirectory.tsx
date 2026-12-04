"use client";

import AnimatedFigure from "@/components/dashboard/AnimatedFigure";
import Link from "next/link";
import { Modal } from "antd";
import { useState } from "react";
import { LuBuilding2, LuChevronRight, LuSearch, LuUsers, LuZap } from "react-icons/lu";
import { DASHBOARD_MODULES, type WasteModuleId } from "@/config/dashboard";
import Icon from "@/components/dashboard/Icon";

interface FinancialYearRecord {
  id: string;
  financialYear: string;
  legalName: string;
  entityType: string;
  state: string;
}

export interface ConnectedCompany {
  legalName: string;
  tradeName: string;
  entityType: string;
  wasteModule: WasteModuleId;
  records: FinancialYearRecord[];
}

const tones: Record<WasteModuleId, { accent: string; badge: string }> = {
  "plastic-waste": { accent: "bg-emerald-600", badge: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  "e-waste": { accent: "bg-violet-600", badge: "bg-violet-50 text-violet-800 dark:bg-violet-950 dark:text-violet-200" },
  "battery-waste": { accent: "bg-amber-600", badge: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200" },
  elv: { accent: "bg-blue-600", badge: "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200" },
  "used-oil": { accent: "bg-slate-600", badge: "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200" },
};

const modules = DASHBOARD_MODULES.map((module) => ({
  ...module,
  title: module.id === "elv" ? "ELV" : module.title,
}));
const moduleById = new Map(modules.map((module) => [module.id, module]));
const surface = "rounded-2xl border border-slate-200 bg-white dark:border-[#354A40] dark:bg-[#213129]";
const field = "kj-focus-ring h-11 w-full rounded-xl border border-slate-200 bg-slate-50 text-sm dark:border-[#45574D] dark:bg-[#192720]";
const action = "kj-focus-ring inline-flex items-center gap-0.5 rounded font-medium text-orange-700 hover:underline dark:text-orange-300";
const yearBadge = "rounded-full bg-indigo-50 px-3 py-1 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200";
const modalClasses = {
  container: "dark:!bg-[#213129] dark:!text-slate-100",
  header: "dark:!bg-[#213129]",
  title: "dark:!text-slate-100",
  close: "dark:!text-slate-300",
};

export default function ClientConnectDirectory({ companies }: { companies: ConnectedCompany[] }) {
  const [search, setSearch] = useState("");
  const [wasteType, setWasteType] = useState("all");
  const [selectedCompany, setSelectedCompany] = useState<ConnectedCompany | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<FinancialYearRecord | null>(null);
  const selectedWaste = selectedCompany && moduleById.get(selectedCompany.wasteModule);
  const query = search.trim().toLowerCase();
  const matches = companies.filter((company) =>
    (wasteType === "all" || company.wasteModule === wasteType)
    && [company.legalName, company.tradeName, company.entityType]
      .some((value) => value?.toLowerCase().includes(query))
  );

  return (
    <div className="mt-8 space-y-5 text-slate-900 dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-orange-600 text-white shadow-sm">
            <LuUsers aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Client Connect</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Select a client to view their pre-audit details in read-only mode.</p>
          </div>
        </div>
        <p aria-live="polite" className={`${surface} px-4 py-2 text-sm shadow-sm`}>
          <span className="font-semibold text-orange-700 dark:text-orange-300"><AnimatedFigure value={matches.length} /></span> / <AnimatedFigure value={companies.length} /> companies
        </p>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {modules.map((module) => (
          <div key={module.id} className={`${surface} flex items-center gap-3 p-4`}>
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-[#192720] dark:text-slate-300">
              {module.id === "e-waste" ? <LuZap aria-hidden="true" className="size-5" /> : <Icon name={module.icon} className="size-5" />}
            </span>
            <div className="flex min-w-0 flex-col-reverse">
              <dt className="text-sm text-slate-600 dark:text-slate-300">{module.title}</dt>
              <dd className="text-2xl font-bold"><AnimatedFigure value={companies.filter((company) => company.wasteModule === module.id).length} /></dd>
            </div>
          </div>
        ))}
      </dl>

      <div className={`${surface} grid gap-3 p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_185px]`}>
        <label className="relative">
          <span className="sr-only">Search clients</span>
          <LuSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-slate-500" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by client name, trade name or entity type..." className={`${field} pl-9 pr-3`} />
        </label>
        <label>
          <span className="sr-only">Filter by waste type</span>
          <select value={wasteType} onChange={(event) => setWasteType(event.target.value)} className={`${field} px-3`}>
            <option value="all">All Waste Types</option>
            {modules.map((module) => <option key={module.id} value={module.id}>{module.title}</option>)}
          </select>
        </label>
      </div>

      {matches.length === 0 ? (
        <p className={`${surface} p-10 text-center text-sm text-slate-600 dark:text-slate-300`}>
          {companies.length ? "No clients match your search and waste type." : "No submitted clients are available yet."}
        </p>
      ) : (
        <section aria-label="Clients" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {matches.map((company) => {
            const { legalName, tradeName, entityType, wasteModule, records } = company;
            const [latest] = records;
            const tone = tones[wasteModule];
            const waste = moduleById.get(wasteModule);

            return (
              <article key={latest.id} className={`${surface} relative flex min-w-0 flex-col overflow-hidden p-4 pt-5`}>
                <div className={`absolute inset-x-0 top-0 h-1 ${tone.accent}`} />
                <header className="flex flex-wrap items-start gap-3">
                  <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl font-bold text-white ${tone.accent}`}>{legalName.trim().charAt(0).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold sm:text-base">
                      <button type="button" aria-haspopup="dialog" onClick={() => setSelectedCompany(company)} title={legalName} className="kj-focus-ring block max-w-full truncate rounded text-left hover:underline">{legalName}</button>
                    </h2>
                    {tradeName && <p title={tradeName} className="mt-0.5 truncate text-sm text-slate-600 dark:text-slate-300">{tradeName}</p>}
                  </div>
                  <span className={`rounded-md px-2 py-1 text-[11px] font-medium uppercase ${tone.badge}`}>{waste?.title}</span>
                </header>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm dark:border-[#354A40]">
                  <p className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    {entityType && <><LuBuilding2 aria-hidden="true" className="size-3.5 shrink-0" />{entityType}</>}
                  </p>
                  <button type="button" aria-haspopup="dialog" onClick={() => setSelectedCompany(company)}
                    aria-label={`Select FY for ${legalName}`} className={`${action} shrink-0`}>
                    Select FY <LuChevronRight aria-hidden="true" className="size-4" />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {latest.financialYear && <span className="rounded-full bg-indigo-50 px-2.5 py-1.5 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">Latest {latest.financialYear}</span>}
                  {records.length > 1 && <span className="rounded-full bg-amber-50 px-2.5 py-1.5 text-amber-800 dark:bg-amber-950 dark:text-amber-200">{records.length} FY records</span>}
                  {records.map((record) => (
                    <button key={record.id} type="button" aria-haspopup="dialog" onClick={() => setSelectedCompany(company)}
                      aria-label={`${legalName}, ${record.financialYear || "pre-audit details"}`}
                      className={`kj-focus-ring rounded-full px-2.5 py-1.5 font-medium hover:underline ${record.id === latest.id ? "bg-orange-700 text-white" : "bg-slate-100 text-slate-700 dark:bg-[#192720] dark:text-slate-200"}`}>
                      {record.financialYear || "View details"}
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
      )}
      <Modal
        open={selectedCompany !== null}
        onCancel={() => {
          if (!selectedRecord) setSelectedCompany(null);
        }}
        keyboard={!selectedRecord}
        footer={null}
        centered
        width={940}
        classNames={modalClasses}
        title={<span className="text-lg font-semibold">{selectedCompany?.legalName}</span>}
      >
        {selectedCompany && (
          <div className="max-h-[65dvh] space-y-3 overflow-y-auto pt-5 sm:px-4 sm:pb-3 sm:pt-8">
            <p className="text-base text-slate-600 dark:text-slate-300">Select the financial year you want to open in read-only mode.</p>
            {selectedCompany.records.map((record) => (
              <article key={record.id} className={`${surface} flex flex-wrap items-center justify-between gap-4 p-4 hover:border-orange-200 sm:p-5`}>
                <div className="min-w-0 flex-1 basis-64">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={yearBadge}>{record.financialYear || "Year unavailable"}</span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${tones[selectedCompany.wasteModule].badge}`}>
                      {selectedWaste && <Icon name={selectedWaste.icon} className="size-3.5" />}{selectedWaste?.title}
                    </span>
                    {record.entityType && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600 dark:bg-[#192720] dark:text-slate-200">{record.entityType}</span>}
                  </div>
                  <dl className="mt-4 grid gap-3 sm:grid-cols-[2fr_1fr]">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Company</dt>
                      <dd className="mt-1 break-words text-base">{record.legalName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">State</dt>
                      <dd className="mt-1 text-base">{record.state || "-"}</dd>
                    </div>
                  </dl>
                </div>
                <button type="button" aria-haspopup="dialog" onClick={() => setSelectedRecord(record)}
                  aria-label={`Open Details for ${record.financialYear || record.legalName}`} className={`${action} text-base`}>
                  Open Details <LuChevronRight aria-hidden="true" className="size-4" />
                </button>
              </article>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={selectedRecord !== null}
        onCancel={() => setSelectedRecord(null)}
        footer={null}
        centered
        width={650}
        zIndex={1100}
        classNames={modalClasses}
        title={<span className="text-lg font-semibold">Confirm Financial Year</span>}
      >
        {selectedRecord && (
          <div className="pt-6 sm:px-4 sm:pt-10">
            <p className="text-base text-slate-600 dark:text-slate-300">
              {selectedRecord.financialYear
                ? <>You have selected <strong className="font-semibold text-slate-900 dark:text-slate-100">{selectedRecord.financialYear}</strong>. Do you want to continue?</>
                : "Do you want to open the selected pre-audit record?"}
            </p>
            <div className="mt-8 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setSelectedRecord(null)}
                className="kj-focus-ring min-h-10 rounded-xl border border-slate-200 px-4 text-base hover:bg-slate-50 dark:border-[#45574D] dark:hover:bg-[#192720]">
                Cancel
              </button>
              <Link href={`/dashboard/client-connect/${encodeURIComponent(selectedRecord.id)}`}
                onNavigate={() => {
                  setSelectedRecord(null);
                  setSelectedCompany(null);
                }}
                className="kj-focus-ring inline-flex min-h-10 items-center rounded-xl bg-orange-700! px-4 text-base font-semibold text-white! hover:bg-orange-800!">
                Continue
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
