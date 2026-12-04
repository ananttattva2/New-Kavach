"use client";

import { Fragment, useState } from "react";
import AuditImagePreview, { type AuditImage } from "@/components/dashboard/AuditImagePreview";
import ReportTablePager from "@/components/dashboard/ReportTablePager";
import { LuMinus, LuPlus } from "react-icons/lu";

export interface SkuComponent {
  id: string;
  code: string;
  description: string;
  status?: string;
  supplier: string;
  supplierState: string;
  supplierStatus?: string;
  image?: AuditImage;
}

export interface SkuDetail {
  id: string;
  plantId: string;
  code: string;
  description: string;
  plant: string;
  status: "Compliant" | "Non-compliant" | "Pending audit";
  components: SkuComponent[];
  image?: AuditImage;
}

function ComponentDetails({ component }: { component: SkuComponent }) {
  return (
    <details className="group rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <summary className="kj-focus-ring flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg px-3 py-2.5">
        <LuPlus aria-hidden="true" className="size-4 shrink-0 group-open:hidden" />
        <LuMinus aria-hidden="true" className="hidden size-4 shrink-0 group-open:block" />
        {component.code && <span className="font-semibold">{component.code}</span>}
        <span>{component.description || "Component"}</span>
        <span className="ml-auto text-xs text-slate-600 dark:text-slate-300">{component.status || "Pending audit"}</span>
      </summary>
      <div className="flex flex-wrap gap-5 border-t border-slate-200 p-3 dark:border-slate-700">
        <AuditImagePreview image={component.image} label="Component image" />
        <dl className="grid content-start gap-2 text-sm">
          <div><dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">Supplier</dt><dd>{component.supplier || "—"}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">Supplier state</dt><dd>{component.supplierState || "—"}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">Registration status</dt><dd>{component.supplierStatus || "—"}</dd></div>
        </dl>
      </div>
    </details>
  );
}

export default function SkuDetailsTable({ rows }: { rows: SkuDetail[] }) {
  const [expanded, setExpanded] = useState("");
  return (
    <ReportTablePager rows={rows} label="Search product or SKU code"
      searchText={(row) => `${row.description} ${row.code}`} onChange={() => setExpanded("")}>
      {(pageRows) => (
      <table aria-label="SKU details" className="w-full min-w-[560px] text-left text-sm">
        <thead className="sticky top-0 bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <tr>{["SKU code", "Product description", "Plant", "Components", "Compliance status"].map((label) =>
            <th key={label} scope="col" className="px-4 py-3">{label}</th>,
          )}</tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
          {pageRows.map((row) => {
            const open = expanded === row.id;
            return (
              <Fragment key={row.id}>
                <tr>
                  <th scope="row" className="px-4 py-3">
                    <button type="button" aria-expanded={open} className="kj-focus-ring inline-flex items-center gap-2 rounded-md font-semibold"
                      onClick={() => setExpanded(open ? "" : row.id)}>
                      {open ? <LuMinus aria-hidden="true" /> : <LuPlus aria-hidden="true" />}{row.code || "SKU code unavailable"}
                    </button>
                  </th>
                  <td className="px-4 py-3">{row.description || "—"}</td>
                  <td className="px-4 py-3">{row.plant || "—"}</td>
                  <td className="px-4 py-3 tabular-nums">{row.components.length}</td>
                  <td className="px-4 py-3 font-medium">{row.status}</td>
                </tr>
                {open && <tr className="bg-slate-50 dark:bg-slate-800/60">
                  <td colSpan={5} className="p-4">
                    <div className="flex flex-wrap items-start gap-4">
                      <AuditImagePreview image={row.image} label="SKU image" />
                      <div className="min-w-[240px] flex-1 space-y-2">
                        {row.components.map((component) => <ComponentDetails key={component.id} component={component} />)}
                      </div>
                    </div>
                  </td>
                </tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      )}
    </ReportTablePager>
  );
}
