"use client";

import { useState } from "react";
import ComponentDetailsTable from "@/components/dashboard/ComponentDetailsTable";
import FinishedGoodsTable from "@/components/dashboard/FinishedGoodsTable";
import PcrContentTable from "@/components/dashboard/PcrContentTable";
import SupplierDetailsTable from "@/components/dashboard/SupplierDetailsTable";
import SupplierCtoTable from "@/components/dashboard/SupplierCtoTable";
import SummaryReport from "@/components/dashboard/SummaryReport";
import FgSkuAuditTable from "@/components/dashboard/FgSkuAuditTable";
import type { ComponentDetailRow, FgSkuAuditData, FinishedGoodRow, PcrContentRow, ProductComplianceImportFile, SupplierCtoRow, SupplierDetailRow } from "@/config/product-compliance";

type WorkspaceModule = "product-compliance" | "fg-sku-audit";
type ProductComplianceTab = "finished-goods" | "components" | "suppliers" | "pcr-content" | "supplier-cto" | "summary-report";

const PRODUCT_COMPLIANCE_TABS: ReadonlyArray<{
  id: ProductComplianceTab;
  label: string;
  description: string;
}> = [
  { id: "finished-goods", label: "Finished Goods / SKU Details", description: "Review finished goods and SKU-level product information." },
  { id: "components", label: "Component Details", description: "Review the components and material composition used in each product." },
  { id: "suppliers", label: "Supplier Details", description: "Review suppliers associated with the plant and its products." },
  { id: "pcr-content", label: "PCR Content Used", description: "Review post-consumer recycled content used in products and components." },
  { id: "supplier-cto", label: "Supplier CTO Checked", description: "Review supplier CTO verification and supporting compliance records." },
  { id: "summary-report", label: "Summary Report", description: "Aggregated summary of all product compliance sections for this plant." },
];

const FG_SKU_AUDIT_SECTION = {
  label: "FG / SKU Audit Remarks",
  description: "Auditor marks each component compliant or non-compliant; SKU status is derived automatically.",
} as const;

type Props = {
  registrationId: string;
  plantId: string;
  plantName: string;
  companyName: string;
  financialYear: string;
  initialRows: FinishedGoodRow[];
  initialImportFiles: ProductComplianceImportFile[];
  initialComponentRows: ComponentDetailRow[];
  initialPcrRows: PcrContentRow[];
  initialSupplierRows?: SupplierDetailRow[];
  initialSupplierCtoRows?: SupplierCtoRow[];
  initialFgSkuAudit?: FgSkuAuditData;
  readOnly?: boolean;
  supplierView?: boolean;
};

export default function ProductComplianceWorkspace({ registrationId, plantId, plantName, companyName, financialYear, initialRows, initialImportFiles, initialComponentRows, initialPcrRows, initialSupplierRows, initialSupplierCtoRows, initialFgSkuAudit, readOnly = false, supplierView = false }: Props) {
  const visibleTabs = supplierView
    ? PRODUCT_COMPLIANCE_TABS.filter((tab) => tab.id === "components" || tab.id === "suppliers")
    : PRODUCT_COMPLIANCE_TABS;
  const [activeModule, setActiveModule] = useState<WorkspaceModule>("product-compliance");
  const [activeTab, setActiveTab] = useState<ProductComplianceTab>(() => supplierView ? "suppliers" : "finished-goods");
  const [finishedGoodRows, setFinishedGoodRows] = useState(initialRows);
  const [importFiles, setImportFiles] = useState(initialImportFiles);
  const [componentRows, setComponentRows] = useState(initialComponentRows);
  const [pcrRows, setPcrRows] = useState(initialPcrRows);
  const [supplierRows, setSupplierRows] = useState(initialSupplierRows ?? []);
  const [supplierCtoRows, setSupplierCtoRows] = useState(initialSupplierCtoRows ?? []);
  const selectedTab = activeModule === "fg-sku-audit"
    ? FG_SKU_AUDIT_SECTION
    : visibleTabs.find((tab) => tab.id === activeTab) ?? visibleTabs[0];

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm dark:border-[#334155] dark:bg-[#1e293b]">
        <div role="tablist" aria-label="Onsite audit modules" className="flex min-h-12 flex-wrap items-center gap-2 border-b border-[#E2E8F4] bg-[#F8FAFE] px-3 py-2 dark:border-[#334155] dark:bg-[#1E293B]">
          <button
            type="button"
            role="tab"
            aria-selected={activeModule === "product-compliance"}
            onClick={() => setActiveModule("product-compliance")}
            className={`kj-focus-ring min-h-9 rounded-lg border px-4 text-xs font-semibold tracking-[0.01em] transition-all duration-200 ${activeModule === "product-compliance" ? "border-[#3559C7] bg-[#3559C7] text-white shadow-[0_3px_8px_rgba(53,89,199,0.22)] dark:border-[#6684E8] dark:bg-[#6684E8] dark:text-[#111827]" : "border-transparent bg-transparent text-[#617086] hover:border-[#CBD6F6] hover:bg-[#EEF3FF] hover:text-[#294DB8] dark:text-[#CBD5E1] dark:hover:border-[#52669F] dark:hover:bg-[#2C3D72] dark:hover:text-[#DCE5FF]"}`}
          >
            Product Compliance
          </button>
          {!supplierView && (
            <button
              type="button"
              role="tab"
              aria-selected={activeModule === "fg-sku-audit"}
              onClick={() => setActiveModule("fg-sku-audit")}
              className={`kj-focus-ring min-h-9 rounded-lg border px-4 text-xs font-semibold tracking-[0.01em] transition-all duration-200 ${activeModule === "fg-sku-audit" ? "border-[#3559C7] bg-[#3559C7] text-white shadow-[0_3px_8px_rgba(53,89,199,0.22)] dark:border-[#6684E8] dark:bg-[#6684E8] dark:text-[#111827]" : "border-[#C7D3F8] bg-[#EEF3FF] text-[#3156C8] hover:border-[#8FA6ED] hover:bg-[#E3EBFF] dark:border-[#52669F] dark:bg-[#2C3D72] dark:text-[#DCE5FF]"}`}
            >
              FG / SKU Audit Remarks
            </button>
          )}
          <span className="ml-auto hidden text-xs text-[#718096] dark:text-[#94A3B8] lg:inline">Select a module to continue</span>
        </div>

        {activeModule === "product-compliance" && <div className="p-2.5 sm:p-3">
          <div role="tablist" aria-label="Product compliance sections" className="flex w-full gap-1.5 overflow-x-auto rounded-xl border border-[#E1E7F2] bg-[#F5F7FB] p-1.5 [scrollbar-color:#B7C3D8_transparent] [scrollbar-width:thin] dark:border-[#334155] dark:bg-[#1E293B]">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls="product-compliance-panel"
                onClick={() => setActiveTab(tab.id)}
                className={`kj-focus-ring min-h-10 min-w-max flex-1 whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-semibold transition-all duration-200 ${activeTab === tab.id ? "border-[#B9C8F7] bg-[#EAF0FF] text-[#294DB8] shadow-[0_2px_6px_rgba(49,78,170,0.12)] dark:border-[#5E78CC] dark:bg-[#2C3D72] dark:text-[#DCE5FF]" : "border-transparent bg-transparent text-[#58677A] hover:border-[#D6DEEC] hover:bg-white hover:text-[#3156C8] dark:text-[#CBD5E1] dark:hover:border-[#475569] dark:hover:bg-[#1E293B] dark:hover:text-[#AFC0FF]"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>}
      </section>

      <section id="product-compliance-panel" role="tabpanel" className="rounded-xl border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(23,43,36,0.05)] dark:border-[#334155] dark:bg-[#1e293b]">
        <header className="rounded-t-xl border-b border-[#E2E8F0] bg-[#FAFCFA] px-5 py-4 dark:border-[#334155] dark:bg-[#1E293B]">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#3156C8] dark:text-[#9EB1F4]">{activeModule === "fg-sku-audit" ? "Audit Review" : "Product Compliance"}</p>
          <h2 className="mt-1 text-base font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{selectedTab.label}</h2>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#94A3B8]">{selectedTab.description}</p>
        </header>
        <div className="p-3 sm:p-4">
          {activeModule === "fg-sku-audit" ? (
            <FgSkuAuditTable
              registrationId={registrationId}
              plantId={plantId}
              finishedGoodRows={finishedGoodRows}
              componentRows={componentRows}
              supplierRows={supplierRows}
              pcrRows={pcrRows}
              initialData={initialFgSkuAudit}
              readOnly={readOnly}
            />
          ) : activeTab === "finished-goods" ? (
            <FinishedGoodsTable
              registrationId={registrationId}
              plantId={plantId}
              plantName={plantName}
              companyName={companyName}
              financialYear={financialYear}
              initialRows={finishedGoodRows}
              initialImportFiles={importFiles}
              onSaved={setFinishedGoodRows}
              onWorkbookUploaded={(file) => setImportFiles((previous) => [...previous, file])}
              onWorkbooksCleared={() => setImportFiles([])}
              readOnly={readOnly}
            />
          ) : activeTab === "components" ? (
            <ComponentDetailsTable
              registrationId={registrationId}
              plantId={plantId}
              finishedGoodRows={finishedGoodRows}
              initialRows={componentRows}
              onSaved={setComponentRows}
              readOnly={readOnly}
              supplierEditMode={supplierView}
            />
          ) : activeTab === "pcr-content" ? (
            <PcrContentTable
              registrationId={registrationId}
              plantId={plantId}
              companyName={companyName}
              finishedGoodRows={finishedGoodRows}
              componentRows={componentRows}
              initialRows={pcrRows}
              onSaved={setPcrRows}
              readOnly={readOnly}
            />
          ) : activeTab === "suppliers" ? (
            <SupplierDetailsTable
              registrationId={registrationId}
              plantId={plantId}
              finishedGoodRows={finishedGoodRows}
              componentRows={componentRows}
              initialRows={supplierRows}
              onSaved={setSupplierRows}
              readOnly={readOnly}
              supplierEditMode={supplierView}
            />
          ) : activeTab === "supplier-cto" ? (
            <SupplierCtoTable
              registrationId={registrationId}
              plantId={plantId}
              finishedGoodRows={finishedGoodRows}
              componentRows={componentRows}
              supplierRows={supplierRows}
              initialRows={supplierCtoRows}
              onSaved={setSupplierCtoRows}
              readOnly={readOnly}
            />
          ) : activeTab === "summary-report" ? (
            <SummaryReport
              companyName={companyName}
              plantName={plantName}
              financialYear={financialYear}
              finishedGoodRows={finishedGoodRows}
              componentRows={componentRows}
              supplierRows={supplierRows}
              pcrRows={pcrRows}
              supplierCtoRows={supplierCtoRows}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}
