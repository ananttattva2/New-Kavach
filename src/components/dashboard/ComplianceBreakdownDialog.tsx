"use client";

import { Modal } from "antd";
import { useState, type ReactNode } from "react";
import { LuArrowUpRight } from "react-icons/lu";

export default function ComplianceBreakdownDialog({ title, company, year, metrics, trigger, children }: {
  title: string;
  company: string;
  year: string;
  metrics?: ReactNode;
  trigger?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        aria-label={`Expand ${title}`} title={`Open ${title}`}
        className={trigger
          ? "kj-focus-ring block size-full rounded-lg px-2 py-2.5 hover:bg-blue-50 dark:hover:bg-slate-700"
          : "kj-focus-ring ml-auto grid size-8 shrink-0 place-items-center rounded-lg border border-current/20 hover:bg-black/5 dark:hover:bg-white/10"}>
        {trigger ?? <LuArrowUpRight aria-hidden="true" className="size-4" />}
      </button>
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} centered width={1000}
        title={<span className="text-xl font-bold text-[#102653] dark:text-slate-100">{title}</span>}
        classNames={{ container: "dark:bg-slate-950! dark:text-slate-100!", header: "dark:bg-slate-950!", title: "dark:text-slate-100!", close: "dark:text-slate-200!" }}>
        <div className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-100">
            <span>{company}</span>
            {year && <span className="rounded-full bg-white px-2.5 py-1 text-xs dark:bg-slate-700">FY {year}</span>}
          </div>
          {metrics}
          <div className="rounded-xl border border-slate-200 [&>div]:max-h-[60dvh] [&>div]:overflow-auto dark:border-slate-700">
            {children}
          </div>
        </div>
      </Modal>
    </>
  );
}
