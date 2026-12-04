"use client";

import { Modal } from "antd";
import dynamic from "next/dynamic";
import { Fragment, useState } from "react";
import { LuArrowUpRight, LuMapPin, LuMinus, LuPlus } from "react-icons/lu";
import ComplianceMetricCards from "@/components/dashboard/ComplianceMetricCards";
import SkuDetailsTable, { type SkuDetail } from "@/components/dashboard/SkuDetailsTable";

const IndiaSupplierMap = dynamic(() => import("@/components/dashboard/IndiaSupplierMap"), {
  loading: () => <p className="p-4 text-sm">Loading map...</p>,
});

export interface StateSupplierRow {
  state: string;
  purchase: number;
  recycled: number;
  virgin: number;
  skuCount: number;
  suppliers: { id: string; name: string; status: string; skus: SkuDetail[] }[];
  plants: { id: string; name: string; location: string }[];
}

const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format;
const column = "px-3 py-3 text-right";
const expand = "kj-focus-ring inline-flex items-center gap-2 rounded-md text-left font-semibold hover:text-emerald-700 dark:hover:text-emerald-300";

function StateSuppliers({ row }: { row: StateSupplierRow }) {
  const [supplier, setSupplier] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {row.suppliers.length ? row.suppliers.map((entry) => {
        const supplierOpen = supplier === entry.id;
        return (
          <div key={entry.id} className="rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <button type="button" aria-expanded={supplierOpen}
              onClick={() => setSupplier(supplierOpen ? null : entry.id)}
              className={`${expand} w-full flex-wrap px-3 py-2.5`}>
              {supplierOpen ? <LuMinus aria-hidden="true" /> : <LuPlus aria-hidden="true" />}{entry.name}
              <span className="ml-auto text-xs font-medium text-slate-600 dark:text-slate-300">{entry.status} · {entry.skus.length} {entry.skus.length === 1 ? "SKU" : "SKUs"}</span>
            </button>
            {supplierOpen && (
              <div className="border-t border-slate-200 dark:border-slate-700">
                <SkuDetailsTable rows={entry.skus} />
              </div>
            )}
          </div>
        );
      }) : <p className="text-sm text-slate-600 dark:text-slate-300">No suppliers recorded for this state.</p>}
      {row.plants.length > 0 && <p className="pt-1 text-xs text-slate-600 dark:text-slate-300">Associated client plants · {row.plants.map((plant) => plant.name).join(", ")}</p>}
    </div>
  );
}

export default function StateSupplierReport({ rows, company, year, totals }: {
  rows: StateSupplierRow[];
  company: string;
  year: string;
  totals: { suppliers: number; skuCount: number; purchase: number; recycled: number; virgin: number };
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [mapState, setMapState] = useState<string | null>(null);
  const selected = rows.find((row) => row.state === mapState);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        aria-label="Expand State-wise Supplier Summary" title="Open state-wise report"
        className="kj-focus-ring ml-auto grid size-8 shrink-0 place-items-center rounded-lg border border-current/20 hover:bg-black/5 dark:hover:bg-white/10">
        <LuArrowUpRight aria-hidden="true" className="size-4" />
      </button>
      <Modal open={open} onCancel={() => {
        setMapState(null);
        setOpen(false);
      }} footer={null} centered width={1280}
        title={<span className="text-xl font-bold text-[#102653] dark:text-slate-100">State-wise Supplier Report</span>}
        classNames={{ container: "dark:bg-slate-950! dark:text-slate-100!", header: "dark:bg-slate-950!", title: "dark:text-slate-100!", close: "dark:text-slate-200!" }}>
        <div className="max-h-[76dvh] space-y-4 overflow-y-auto pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-slate-800">
            <span className="font-semibold">{company}{year && ` · FY ${year}`}</span>
            {rows.length > 0 && <button type="button" aria-expanded={showMap} onClick={() => setShowMap(!showMap)}
              className="kj-focus-ring inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900">
              <LuMapPin aria-hidden="true" />{showMap ? "Hide map" : "Show map"}
            </button>}
          </div>
          <ComplianceMetricCards values={[
            ["States with records", rows.filter((row) => row.state !== "Unspecified").length],
            ["Suppliers", totals.suppliers], ["Total SKUs", totals.skuCount], ["Annual purchase (MT)", totals.purchase],
            ["Recycled (MT)", totals.recycled], ["Virgin (MT)", totals.virgin],
          ]} />
          {open && showMap && rows.length > 0 && <IndiaSupplierMap rows={rows} selected={mapState ?? state ?? ""} onSelect={setMapState} />}
          {rows.length ? (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table aria-label="State-wise supplier details" className="w-full min-w-[700px] text-left text-sm tabular-nums">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3">State</th>
                    {["Suppliers", "SKUs", "Purchase (MT)", "Recycled (MT)", "Virgin (MT)"].map((label) => <th key={label} scope="col" className={column}>{label}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {rows.map((row) => {
                    const active = row.state === state;
                    return (
                      <Fragment key={row.state}>
                        <tr className={active ? "bg-slate-50 dark:bg-slate-800/60" : ""}>
                          <th scope="row" className="px-4 py-3">
                            <button type="button" aria-expanded={active} className={expand} onClick={() => setState(active ? null : row.state)}>
                              {active ? <LuMinus aria-hidden="true" /> : <LuPlus aria-hidden="true" />}{row.state}
                            </button>
                          </th>
                          {[row.suppliers.length, row.skuCount, row.purchase, row.recycled, row.virgin].map((value, index) => <td key={index} className={column}>{format(value)}</td>)}
                        </tr>
                        {active && (
                          <tr className="bg-slate-50 dark:bg-slate-800/60">
                            <td colSpan={6} className="space-y-2 p-4">
                              <StateSuppliers row={row} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="p-4 text-sm">No state-wise supplier records are available for this financial year.</p>}
        </div>
      </Modal>
      <Modal open={open && selected !== undefined} onCancel={() => setMapState(null)} footer={null} centered width={1000}
        title={<span className="text-xl font-bold text-[#102653] dark:text-slate-100">{selected?.state} Supplier Details</span>}
        classNames={{ container: "dark:bg-slate-950! dark:text-slate-100!", header: "dark:bg-slate-950!", title: "dark:text-slate-100!", close: "dark:text-slate-200!" }}>
        {selected && (
          <div className="max-h-[70dvh] space-y-4 overflow-y-auto pt-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">{company}{year && ` · FY ${year}`}</p>
            <ComplianceMetricCards values={[
              ["Suppliers", selected.suppliers.length], ["SKUs", selected.skuCount], ["Purchase (MT)", selected.purchase],
              ["Recycled (MT)", selected.recycled], ["Virgin (MT)", selected.virgin],
            ]} />
            <StateSuppliers key={selected.state} row={selected} />
          </div>
        )}
      </Modal>
    </>
  );
}
