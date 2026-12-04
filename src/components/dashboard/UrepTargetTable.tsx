"use client";

import { useState } from "react";
import { LuCircleAlert, LuCircleCheck } from "react-icons/lu";
import type { PostAuditPlantData } from "@/components/dashboard/PostAuditCheck";
import { calcMonthlyPurchaseMT, calcRecycledQty } from "@/lib/pcr-quantities";
import { UREP_YEARS, normalizeUrepTarget, type UrepTarget, type UrepYear } from "@/lib/urep-targets";

const field = "kj-focus-ring rounded-md border border-slate-300 bg-white px-2 py-1 text-xs dark:border-[#45574D] dark:bg-[#192720]";
const tableHeader = "border-y border-slate-200 bg-slate-50 text-slate-700 dark:border-[#354A40] dark:bg-[#26382F] dark:text-slate-200";
const rowsClass = "divide-y divide-slate-100 dark:divide-[#354A40]";
const decimal = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const keyFor = ({ category, year }: UrepTarget) => `${year}:${category}`;

export default function UrepTargetTable({ targets, plants, financialYear, canEdit, onTargetSaved }: {
  targets: UrepTarget[];
  plants: PostAuditPlantData[];
  onTargetSaved: (target: UrepTarget) => void;
  financialYear: string;
  canEdit: boolean;
}) {
  const [year, setYear] = useState<UrepYear>(() => UREP_YEARS.find((option) => option === financialYear) ?? "2025-26");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const yearTargets = targets.filter((row) => row.year === year);
  const matchesAuditYear = year === financialYear;
  const volumes = new Map<string, { purchase: number; recycled: number }>();
  if (matchesAuditYear) {
    for (const plant of plants) {
      const goods = new Set(plant.finishedGoodRows.map((row) => row.id));
      const categories = new Map(plant.componentRows.map((row) => [row.id, row.categoryOfEpr?.trim()]));
      for (const row of plant.pcrRows) {
        const category = categories.get(row.id);
        if (!category || !goods.has(row.id)) continue;
        const totals = volumes.get(category) ?? { purchase: 0, recycled: 0 };
        totals.purchase += calcMonthlyPurchaseMT(row);
        totals.recycled += calcRecycledQty(row);
        volumes.set(category, totals);
      }
    }
  }

  async function save(row: UrepTarget, value: string) {
    const key = keyFor(row);
    const targetValue = normalizeUrepTarget(value);
    if (!canEdit || saving[key]) return;
    setDrafts((previous) => ({ ...previous, [key]: String(targetValue) }));
    if (targetValue === row.targetValue) {
      setFeedback((previous) => ({ ...previous, [key]: "" }));
      return;
    }

    setSaving((previous) => ({ ...previous, [key]: true }));
    setFeedback((previous) => ({ ...previous, [key]: "Saving…" }));
    try {
      const response = await fetch("/api/urep-targets", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: row.category, year: row.year, targetValue }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "The target could not be saved.");
      onTargetSaved({ ...row, targetValue });
      setFeedback((previous) => ({ ...previous, [key]: "Saved" }));
    } catch (error) {
      setDrafts((previous) => ({ ...previous, [key]: String(row.targetValue) }));
      setFeedback((previous) => ({ ...previous, [key]: error instanceof Error ? error.message : "The target could not be saved." }));
    } finally {
      setSaving((previous) => ({ ...previous, [key]: false }));
    }
  }

  return (
    <section className="rounded-xl border border-[#DCE7DF] bg-white p-4 shadow-sm sm:p-5 dark:border-[#354A40] dark:bg-[#213129]">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">UREP Target (Normalized)</h3>
          <p className="mt-1 text-sm text-[#5E7066] dark:text-[#AAB8B0]">
            {canEdit ? "Shared recycled-content targets. Changes save when you leave a field." : "Read-only view of shared recycled-content targets."}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium">
          Financial year
          <select value={year} onChange={(event) => setYear(event.target.value as UrepYear)} className={field}>
            {UREP_YEARS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-80 table-fixed text-left text-xs">
          <thead className={tableHeader}>
            <tr><th scope="col" className="px-3 py-2">Category</th><th scope="col" className="px-3 py-2">Year</th><th scope="col" className="px-3 py-2 text-right">Target Value</th></tr>
          </thead>
          <tbody className={rowsClass}>
            {yearTargets.map((row) => {
              const key = keyFor(row);
              return (
                <tr key={key}>
                  <th scope="row" className="px-3 py-1 font-medium">{row.category}</th>
                  <td className="px-3 py-1 tabular-nums">{row.year}</td>
                  <td className="px-3 py-1">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <span role="status" className="text-xs text-[#5E7066] dark:text-[#AAB8B0]">{feedback[key]}</span>
                      <input type="number" min={0} max={100} step="any" className={`${field} w-20 text-right tabular-nums read-only:bg-[#F4F7F5] dark:read-only:bg-[#26382F]`}
                        aria-label={`${row.category} recycled target for ${row.year} in percent`}
                        value={drafts[key] ?? row.targetValue} readOnly={!canEdit || saving[key]}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDrafts((previous) => ({ ...previous, [key]: value }));
                        }}
                        onBlur={(event) => void save(row, event.currentTarget.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") event.currentTarget.blur();
                        }} />
                      <span aria-hidden="true">%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="mt-6" aria-labelledby="urep-performance-heading">
        <h3 id="urep-performance-heading" className="text-base font-semibold">UREP Performance Summary</h3>
        <p className="mb-3 mt-1 text-xs text-[#5E7066] dark:text-[#AAB8B0]">
          {matchesAuditYear ? "Compare recycled targets with recorded performance by EPR category across all plants." : `Purchase and recycled quantities are available for this audit’s financial year (${financialYear || "unspecified"}).`}
        </p>
        <div className="overflow-x-auto">
          <table aria-labelledby="urep-performance-heading" className="w-full min-w-[680px] text-right text-xs tabular-nums">
            <thead className={tableHeader}>
              <tr>
                {["EPR Category", "Target %", "Monthly Purchase (MT)", "Target Qty (MT)", "Recycled %", "Recycled Qty (MT)", "Deviation (pp)"].map((label, index) => (
                  <th key={label} scope="col" className={`px-3 py-2 ${index === 0 ? "text-left" : ""}`}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className={rowsClass}>
              {yearTargets.map(({ category, targetValue }) => {
                const { purchase = 0, recycled = 0 } = volumes.get(category) ?? {};
                const recycledPercent = purchase > 0 ? recycled / purchase * 100 : 0;
                const deviation = targetValue - recycledPercent;
                const shortfall = deviation > 0.005;
                return (
                  <tr key={category}>
                    <th scope="row" className="px-3 py-1.5 text-left font-medium">{category}</th>
                    <td className="px-3 py-1.5">{decimal.format(targetValue)}</td>
                    {[purchase, purchase * targetValue / 100, recycledPercent, recycled].map((value, index) => (
                      <td key={index} className="px-3 py-1.5">{matchesAuditYear ? decimal.format(value) : "—"}</td>
                    ))}
                    <td className="px-3 py-1.5">
                      {matchesAuditYear ? (
                        <span className={`inline-flex items-center gap-1 font-medium ${shortfall ? "text-red-700 dark:text-red-300" : "text-emerald-700 dark:text-emerald-300"}`}>
                          {shortfall ? <LuCircleAlert aria-hidden="true" /> : <LuCircleCheck aria-hidden="true" />}
                          <span className="sr-only">{shortfall ? "Below target: " : "At or above target: "}</span>
                          {decimal.format(Math.abs(deviation) < 0.005 ? 0 : deviation)}
                        </span>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
