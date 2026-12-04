"use client";

import boundaries from "@/config/india-state-paths.json";
import { LuMapPin } from "react-icons/lu";
import type { StateSupplierRow } from "@/components/dashboard/StateSupplierReport";

const aliases: Record<string, string> = {
  "new delhi": "delhi",
  "nct of delhi": "delhi",
  "delhi ncr": "delhi",
  "orissa": "odisha",
  "uttaranchal": "uttarakhand",
  "pondicherry": "puducherry",
  "andaman and nicobar islands": "andaman and nicobar",
  "daman and diu": "dadra and nagar haveli and daman and diu",
  "dadra and nagar haveli": "dadra and nagar haveli and daman and diu",
};

function stateKey(value: string) {
  const key = value.toLowerCase().replace(/&/g, " and ").replace(/[^a-z ]/g, "").trim().replace(/\s+/g, " ");
  return aliases[key] ?? key;
}

const palette = ["#a7e7c2", "#69c895", "#299567", "#126344"];
const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format;

export default function IndiaSupplierMap({ rows, selected, onSelect }: {
  rows: StateSupplierRow[];
  selected: string;
  onSelect: (state: string) => void;
}) {
  const byState = new Map<string, StateSupplierRow[]>();
  for (const row of rows) {
    const key = stateKey(row.state);
    byState.set(key, [...(byState.get(key) ?? []), row]);
  }
  const purchaseFor = (matches: StateSupplierRow[]) => matches.reduce((sum, row) => sum + row.purchase, 0);
  const largest = Math.max(0, ...Array.from(byState.values(), purchaseFor));

  return (
    <section aria-labelledby="supplier-map-title" className="min-w-0 self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"><LuMapPin aria-hidden="true" className="size-4" /></span>
          <h3 id="supplier-map-title" className="text-sm font-bold text-[#102653] dark:text-slate-100">Supplier Coverage in India</h3>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{selected || "Select a state"}</span>
      </header>
      <div className="bg-[#f5f8fa] px-3 py-2 dark:bg-slate-950">
      <svg viewBox="0 0 410 485" aria-label="India state supplier coverage map" role="group"
        className="mx-auto block h-auto max-h-[420px] w-full">
        {boundaries.map(({ name, path }) => {
          const matches = byState.get(stateKey(name)) ?? [];
          const row = matches.find((entry) => entry.state === selected) ?? matches[0];
          const active = row?.state === selected;
          const purchase = purchaseFor(matches);
          const intensity = largest > 0 ? Math.min(3, Math.floor(Math.sqrt(Math.max(0, purchase) / largest) * 4)) : 0;
          const label = row ? `${name}, ${format(purchase)} MT purchased` : `${name}, no records`;
          return (
            <path key={name} d={path} fillRule="evenodd"
              style={{ fill: row ? palette[intensity] : undefined }}
              className={`stroke-white dark:stroke-slate-950 ${row ? "cursor-pointer hover:brightness-110 focus:stroke-blue-700 focus:outline-none" : "fill-slate-200 dark:fill-slate-700"} ${active ? "stroke-[2.5] !stroke-blue-800 dark:!stroke-blue-300" : "stroke-[0.8]"}`}
              vectorEffect="non-scaling-stroke"
              role={row ? "button" : undefined} tabIndex={row ? 0 : undefined}
              aria-label={label} aria-pressed={row ? active : undefined}
              onClick={row ? () => onSelect(row.state) : undefined}
              onKeyDown={row ? (event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(row.state);
                }
              } : undefined}>
              <title>{label}</title>
            </path>
          );
        })}
      </svg>
      </div>
      <footer className="space-y-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>Annual purchase</span>
            <span aria-hidden="true" className="flex gap-px overflow-hidden rounded-full">
              {palette.map((color) => <span key={color} className="h-2 w-4" style={{ backgroundColor: color }} />)}
            </span>
            <span>Low to high</span>
          </span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-slate-200 dark:bg-slate-700" /> No records</span>
        </div>
        <p className="text-[11px]">Boundaries: <a href="https://www.geoboundaries.org/" className="underline">DataMeet via geoBoundaries</a> · <a href="https://creativecommons.org/licenses/by/2.5/in/" className="underline">CC BY 2.5 IN</a> · simplified</p>
      </footer>
    </section>
  );
}
