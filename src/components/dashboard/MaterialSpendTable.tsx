"use client";

import AuditImagePreview, { type AuditImage } from "@/components/dashboard/AuditImagePreview";
import { Fragment, useState } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";

export interface ComponentSpend {
  id: string;
  supplier: string;
  product: string;
  skuImage?: AuditImage;
  component: string;
  purchase: number;
  recycled: number;
  recycledAmount: number;
  virgin: number;
  virginAmount: number;
}

export interface MaterialSpendRow extends Pick<ComponentSpend, "recycled" | "recycledAmount" | "virgin" | "virginAmount"> {
  name: string;
  components: ComponentSpend[];
}

const quantity = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format;
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format;
const heading = "bg-slate-50 text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-200";

function SpendCells({ row }: { row: Pick<MaterialSpendRow, "recycled" | "recycledAmount" | "virgin" | "virginAmount"> }) {
  return <>
    <td className="px-3 py-2 text-right">{quantity(row.recycled)}</td>
    <td className="px-3 py-2 text-right">{money(row.recycledAmount)}</td>
    <td className="px-3 py-2 text-right">{quantity(row.virgin)}</td>
    <td className="px-3 py-2 text-right">{money(row.virginAmount)}</td>
  </>;
}

export default function MaterialSpendTable({ rows, dimension }: { rows: MaterialSpendRow[]; dimension: "Category" | "Polymer" | "Industry" }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  if (!rows.length) return <p className="p-4 text-sm text-slate-600 dark:text-slate-300">No {dimension.toLowerCase()} breakdown recorded.</p>;

  return (
    <div className="overflow-auto">
      <table aria-label={`${dimension}-wise spend`} className="w-full min-w-[850px] text-left text-sm tabular-nums">
        <thead className={heading}>
          <tr>
            <th scope="col" className="px-4 py-3">{dimension} name</th>
            {["Recycled qty (MT)", "Recycled amount (₹)", "Virgin qty (MT)", "Virgin amount (₹)", "Total spend (₹)"].map((label) => (
              <th key={label} scope="col" className="px-3 py-3 text-right">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
          {rows.map((row) => {
            const open = expanded === row.name;
            return (
              <Fragment key={row.name}>
                <tr className={open ? "bg-slate-50 dark:bg-slate-800/60" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"}>
                  <th scope="row" className="px-3 py-2 font-semibold">
                    <button type="button" aria-expanded={open} onClick={() => setExpanded((previous) =>
                      previous === row.name ? null : row.name,
                    )} className="kj-focus-ring flex items-center gap-2 rounded-md px-1 py-2 text-left">
                      {open ? <LuMinus aria-hidden="true" /> : <LuPlus aria-hidden="true" />}{row.name}
                    </button>
                  </th>
                  <SpendCells row={row} />
                  <td className="px-3 py-2 text-right font-bold">{money(row.recycledAmount + row.virginAmount)}</td>
                </tr>
                {open && (
                  <tr className="bg-slate-50 dark:bg-slate-800/60">
                    <td colSpan={6} className="p-4">
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                        <table aria-label={`${row.name} component details`} className="w-full text-left text-xs tabular-nums">
                          <thead className={heading}>
                            <tr>
                              {["Supplier name", "Product / SKU", "SKU image", "Component name", "Recycled qty (MT)", "Recycled amt (₹)", "Virgin qty (MT)", "Virgin amt (₹)"].map((label, index) => (
                                <th key={label} scope="col" className={`px-3 py-2 ${index >= 4 ? "text-right" : ""}`}>{label}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {row.components.map((item) => (
                              <tr key={item.id}>
                                <td className="px-3 py-2">{item.supplier || "—"}</td>
                                <td className="px-3 py-2">{item.product || "—"}</td>
                                <td className="px-3 py-2"><AuditImagePreview image={item.skuImage} label={`SKU image for ${item.product || "product"}`} compact /></td>
                                <td className="px-3 py-2">{item.component || "—"}</td>
                                <SpendCells row={item} />
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
