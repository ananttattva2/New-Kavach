"use client";

import { LuDownload } from "react-icons/lu";

export default function ReportPdfButton({ onLight = false }: { onLight?: boolean }) {
  return (
    <button type="button" onClick={() => window.print()}
      className={`kj-focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold ${onLight
        ? "bg-[#102653] text-white hover:bg-[#1f3f63]"
        : "bg-white text-[#102653] hover:bg-blue-50"}`}>
      <LuDownload aria-hidden="true" className="size-4" /> Download PDF
    </button>
  );
}
