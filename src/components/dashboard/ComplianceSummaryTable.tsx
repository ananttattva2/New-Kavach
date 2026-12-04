"use client";

import { useState } from "react";

const pageSize = 5;
const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format;
const percent = (value: number, total: number) => total > 0 ? `${format(value / total * 100)}%` : "—";
const pageButton = "kj-focus-ring rounded-md border border-slate-200 px-2.5 py-1 disabled:opacity-40 dark:border-slate-700";

export default function ComplianceSummaryTable({ label, rows, showSuppliers = false, hasPurchases }: {
  label: string;
  rows: { name: string; suppliers: number; purchase: number; recycled: number; virgin: number }[];
  showSuppliers?: boolean;
  hasPurchases: boolean;
}) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);

  return (
    <>
      <div className="h-[208px] overflow-auto print:h-auto print:overflow-visible">
      <table aria-label={`${label} breakdown`} className="w-full min-w-[430px] table-fixed text-left text-[13px] leading-[14px] tabular-nums">
        <colgroup>
          <col className="w-[28%]" />
          <col className="w-[18%]" span={4} />
        </colgroup>
        <thead className="sticky top-0 z-10 h-9 print:h-auto border-b border-slate-200 bg-slate-50 text-xs print:static text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <tr>
            <th scope="col" className="px-3 py-1">{label}</th>
            <th scope="col" className="px-3 py-1 text-right">{showSuppliers ? "Suppliers" : "Recycled share"}</th>
            <th scope="col" className="px-3 py-1 text-right">Purchase (MT)</th>
            <th scope="col" className="px-3 py-1 text-right text-emerald-800 dark:text-emerald-300">Recycled (MT)</th>
            <th scope="col" className="px-3 py-1 text-right">Virgin (MT)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map(({ name, ...row }, index) => (
            <tr key={name} className={`h-[34px] hover:bg-slate-50 print:h-auto dark:hover:bg-slate-800/50 ${Math.floor(index / pageSize) === current ? "" : "hidden print:table-row"}`}>
              <th scope="row" className="break-words px-3 py-1 font-semibold text-[#102653] dark:text-slate-100">{name}</th>
              <td className="px-3 py-1 text-right text-slate-600 dark:text-slate-300">{showSuppliers ? row.suppliers : percent(row.recycled, row.purchase)}</td>
              {[row.purchase, row.recycled, row.virgin].map((value, index) => (
                <td key={index} className={`break-words px-3 py-1 text-right ${index === 1 && value > 0 ? "font-semibold text-emerald-800 dark:text-emerald-300" : ""}`}>{hasPurchases ? format(value) : "—"}</td>
              ))}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={5} className="px-3 py-4 text-slate-600 dark:text-slate-300">No breakdown recorded.</td></tr>}
        </tbody>
      </table>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-1.5 text-xs text-slate-600 print:hidden dark:border-slate-700 dark:text-slate-300">
        <span aria-live="polite">{rows.length ? `${current * pageSize + 1}–${Math.min((current + 1) * pageSize, rows.length)} of ${rows.length}` : "0 records"}</span>
        <nav aria-label={`${label} summary pagination`} className="flex items-center gap-2">
          <button type="button" className={pageButton} disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
          <span>{current + 1} / {pageCount}</span>
          <button type="button" className={pageButton} disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)}>Next</button>
        </nav>
      </div>
    </>
  );
}
