const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format;

export default function ComplianceMetricCards({ values }: { values: [string, number | string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
      {values.map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800">
          <dt className="text-xs text-slate-600 dark:text-slate-300">{label}</dt>
          <dd className="mt-1 break-words text-lg font-bold tabular-nums text-[#102653] dark:text-slate-100">{typeof value === "number" ? format(value) : value}</dd>
        </div>
      ))}
    </dl>
  );
}
