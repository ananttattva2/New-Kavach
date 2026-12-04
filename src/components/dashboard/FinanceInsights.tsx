"use client";

import { useState } from "react";
import { forecastCategory, scenarioSpend, weightedPrice, type ForecastCategory, type MaterialPrices } from "@/lib/material-forecast";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });
const cash = (value: number | null) => value === null ? "—" : money.format(value);
const mt = (value: number | null) => value === null ? "—" : quantity.format(value);
const input = "kj-focus-ring w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right text-sm dark:border-slate-600 dark:bg-slate-900";
const cell = "px-3 py-2.5 text-right tabular-nums";

export default function FinanceInsights({ year, categories, prices, actualSpend, recordedSpendComplete }: {
  year: string;
  categories: ForecastCategory[];
  prices: MaterialPrices;
  actualSpend: number | null;
  recordedSpendComplete: boolean;
}) {
  const [plan, setPlan] = useState<Record<string, string>>({});
  const [recycledSwing, setRecycledSwing] = useState("10");
  const [virginSwing, setVirginSwing] = useState("10");
  const plans = categories.map((category) => {
    const entered = plan[category.name];
    const value = Number(entered);
    const invalid = entered !== undefined && entered !== "" && (!Number.isFinite(value) || value < category.purchased || value < 0);
    return { category, entered, invalid, forecast: entered && !invalid ? forecastCategory(category, value, prices) : null };
  });
  const forecasts = plans.flatMap(({ forecast }) => forecast ? [forecast] : []);
  const invalidPlan = plans.some(({ invalid }) => invalid);
  const incompletePlan = plans.some(({ category, forecast }) => category.purchased > 0 && !forecast);
  const swing = (value: string) => Math.min(100, Math.max(0, Number(value) || 0));
  const recycledPriceChange = swing(recycledSwing);
  const virginPriceChange = swing(virginSwing);
  const remainingSpend = !invalidPlan && forecasts.length ? scenarioSpend(forecasts) : null;
  const scenarios = [
    ["Lower prices", -recycledPriceChange, -virginPriceChange],
    ["Current prices", 0, 0],
    ["Higher prices", recycledPriceChange, virginPriceChange],
  ] as const;

  return (
    <section aria-labelledby="finance-insights-title" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden sm:p-5 dark:border-slate-700 dark:bg-slate-900">
      <header>
        <h2 id="finance-insights-title" className="text-lg font-bold text-[#102653] dark:text-blue-100">Finance Insights</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Enter your planned total purchases for {year ? `FY ${year}` : "the year"} to estimate remaining material spend.</p>
      </header>
      <dl className="grid gap-2 sm:grid-cols-3">
        {[
          ["Recorded spend", cash(actualSpend)],
          ["Weighted recycled rate per MT", cash(weightedPrice(prices.recycled))],
          ["Weighted virgin rate per MT", cash(weightedPrice(prices.virgin))],
        ].map(([label, value]) => <div key={label} className="rounded-xl bg-indigo-50 p-3 dark:bg-slate-800">
          <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</dt>
          <dd className="mt-1 font-bold tabular-nums">{value}</dd>
        </div>)}
      </dl>
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table aria-label="Purchase plan and remaining quantities by category" className="w-full min-w-[850px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left">EPR category</th>
              {["Purchased (MT)", "Full-year plan (MT)", "Recycled target", "Remaining recycled (MT)", "Remaining virgin (MT)", "Recycled rate / MT", "Virgin rate / MT"].map((label) => <th key={label} scope="col" className={cell}>{label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {plans.map(({ category, entered, invalid, forecast }) => (
              <tr key={category.name}>
                <th scope="row" className="px-3 py-2.5 text-left font-semibold">{category.name}</th>
                <td className={cell}>{mt(category.purchased)}</td>
                <td className={cell}>
                  <input type="number" min={Math.max(0, category.purchased)} step="any" aria-label={`${category.name} full-year plan in MT`}
                    aria-invalid={invalid} placeholder="MT" className={input} value={entered ?? ""}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      setPlan((previous) => ({ ...previous, [category.name]: value }));
                    }} />
                </td>
                <td className={cell}>{category.targetPercent === null ? "—" : `${category.targetPercent}%`}</td>
                <td className={cell}>{mt(forecast?.recycled ?? null)}</td>
                <td className={cell}>{mt(forecast?.virgin ?? null)}</td>
                <td className={cell}>{cash(weightedPrice(category.prices.recycled) ?? weightedPrice(prices.recycled))}</td>
                <td className={cell}>{cash(weightedPrice(category.prices.virgin) ?? weightedPrice(prices.virgin))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {invalidPlan && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Full-year plans must be at least as high as the quantities already purchased.</p>}
      {forecasts.some((row) => (row.shortfall ?? 0) > 0.0005) && <p className="text-sm text-amber-800 dark:text-amber-200">The remaining purchase plan is too small to meet at least one recycled target.</p>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs font-semibold">Recycled price change (%)
          <input type="number" min="0" max="100" step="any" className={input} value={recycledSwing}
            onChange={(event) => setRecycledSwing(event.target.value)} onBlur={() => setRecycledSwing(String(recycledPriceChange))} />
        </label>
        <label className="grid gap-1 text-xs font-semibold">Virgin price change (%)
          <input type="number" min="0" max="100" step="any" className={input} value={virginSwing}
            onChange={(event) => setVirginSwing(event.target.value)} onBlur={() => setVirginSwing(String(virginPriceChange))} />
        </label>
      </div>
      <div className="grid gap-2 sm:grid-cols-3" aria-live="polite">
        {scenarios.map(([label, recycledChange, virginChange]) => {
          const spend = remainingSpend === null ? null : scenarioSpend(forecasts, recycledChange, virginChange);
          const yearEnd = actualSpend === null || spend === null || incompletePlan || !recordedSpendComplete ? null : actualSpend + spend;
          return <div key={label} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <h3 className="font-semibold">{label}</h3>
            <dl className="mt-2 space-y-1 text-sm tabular-nums">
              <div className="flex justify-between gap-2"><dt>Remaining spend</dt><dd>{cash(spend)}</dd></div>
              <div className="flex justify-between gap-2"><dt>Change vs current prices</dt><dd>{cash(spend === null || remainingSpend === null ? null : spend - remainingSpend)}</dd></div>
              <div className="flex justify-between gap-2 font-bold"><dt>Year-end spend</dt><dd>{cash(yearEnd)}</dd></div>
              <div className="flex justify-between gap-2"><dt>Change vs current</dt><dd>{cash(spend === null || remainingSpend === null ? null : spend - remainingSpend)}</dd></div>
            </dl>
          </div>;
        })}
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">
        Blank categories are excluded from remaining spend. Enter a plan for every category already purchased to see year-end spend.
        Rates use recorded purchases for each category, with the overall rate as a fallback. Forecasts require a rate for each material still needed and a saved target for each category with remaining purchases.
      </p>
      {!recordedSpendComplete && <p className="text-sm text-amber-800 dark:text-amber-200">Some recorded quantities have no valid rate. Recorded spend includes priced quantities only, and year-end spend is unavailable.</p>}
    </section>
  );
}
