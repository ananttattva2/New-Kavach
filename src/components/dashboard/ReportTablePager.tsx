"use client";

import { useRef, useState, type ReactNode } from "react";
import { LuSearch } from "react-icons/lu";

const PAGE_SIZE = 10;

export default function ReportTablePager<T>({ rows, label, searchText, onChange, children }: {
  rows: T[];
  label: string;
  searchText: (row: T) => string;
  onChange?: () => void;
  children: (rows: T[]) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const filtered = rows.filter((row) => searchText(row).toLowerCase().includes(query.trim().toLowerCase()));
  const last = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, last);
  const start = (current - 1) * PAGE_SIZE;
  const changePage = (next: number) => {
    setPage(next);
    if (viewport.current) viewport.current.scrollTop = 0;
    onChange?.();
  };
  const button = "kj-focus-ring rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40 dark:border-slate-700";
  return (
    <div className="flex max-h-[60dvh] min-w-0 flex-col overflow-hidden!">
      <div className="shrink-0 border-b border-slate-200 p-3 dark:border-slate-700">
        <label className="relative block max-w-sm">
          <span className="sr-only">{label}</span>
          <LuSearch aria-hidden="true" className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-500" />
          <input type="search" value={query} placeholder={label} onChange={(event) => {
            setQuery(event.target.value);
            changePage(1);
          }} className="kj-focus-ring w-full rounded-lg border border-slate-300 px-3 py-2 pl-9 text-sm dark:border-slate-700 dark:bg-slate-900" />
        </label>
      </div>
      <div ref={viewport} className="min-h-0 flex-1 overflow-auto">
        {filtered.length ? children(filtered.slice(start, start + PAGE_SIZE)) : <p className="p-4 text-sm text-slate-600 dark:text-slate-300">{rows.length ? "No matching records." : "No records in this group."}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-3 text-xs dark:border-slate-700">
        <span aria-live="polite">{filtered.length ? `${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length}` : "0 records"}</span>
        <div className="flex items-center gap-2">
          <button type="button" className={button} disabled={current === 1} onClick={() => changePage(current - 1)}>Previous</button>
          <span>Page {current} of {last}</span>
          <button type="button" className={button} disabled={current === last} onClick={() => changePage(current + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
