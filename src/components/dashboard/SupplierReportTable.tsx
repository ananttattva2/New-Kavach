"use client";

import { Fragment, useState } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import ReportTablePager from "@/components/dashboard/ReportTablePager";

export interface SupplierReportRow {
  id: string;
  name: string;
  status: string;
  states: string[];
  products: { id: string; sku: string; product: string; component: string; plant: string }[];
}

export default function SupplierDetailsTable({ rows }: { rows: SupplierReportRow[] }) {
  const [expanded, setExpanded] = useState("");
  return (
    <ReportTablePager rows={rows} label="Search supplier, state, or product" onChange={() => setExpanded("")}
      searchText={(row) => [row.name, ...row.states, ...row.products.flatMap((product) => [product.sku, product.product])].join(" ")}>
      {(pageRows) => (
        <table aria-label="Supplier details" className="w-full min-w-[540px] text-left text-sm">
          <thead className="sticky top-0 bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <tr>{["Supplier", "State", "Registration status", "Components"].map((label) =>
              <th key={label} scope="col" className="px-4 py-3">{label}</th>,
            )}</tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
            {pageRows.map((row) => {
              const open = expanded === row.id;
              return (
                <Fragment key={row.id}>
                  <tr>
                    <th scope="row" className="px-4 py-3"><button type="button" aria-expanded={open}
                      className="kj-focus-ring inline-flex items-center gap-2 rounded text-left font-semibold"
                      onClick={() => setExpanded(open ? "" : row.id)}>
                      {open ? <LuMinus aria-hidden="true" /> : <LuPlus aria-hidden="true" />}{row.name}
                    </button></th>
                    <td className="px-4 py-3">{row.states.join(", ") || "—"}</td>
                    <td className="px-4 py-3">{row.status}</td>
                    <td className="px-4 py-3">{row.products.length}</td>
                  </tr>
                  {open && <tr className="bg-slate-50 dark:bg-slate-800/60">
                    <td colSpan={4} className="p-3">
                      <table aria-label={`Products supplied by ${row.name}`} className="w-full text-left text-xs">
                        <thead><tr>{["SKU code", "Product", "Component", "Client plant"].map((label) => <th key={label} scope="col" className="px-3 py-2">{label}</th>)}</tr></thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                          {row.products.map((product) => <tr key={product.id}>
                            {[product.sku, product.product, product.component, product.plant].map((value, index) => <td key={index} className="px-3 py-2">{value || "—"}</td>)}
                          </tr>)}
                        </tbody>
                      </table>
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
