"use client";

import { Tabs } from "antd";
import UrepTargetTable from "@/components/dashboard/UrepTargetTable";
import type { UrepTarget } from "@/lib/urep-targets";
import { useState } from "react";
import FgSkuAuditTable from "@/components/dashboard/FgSkuAuditTable";
import type {
  ComponentDetailRow,
  FgSkuAuditData,
  FinishedGoodRow,
  PcrContentRow,
  SupplierDetailRow,
} from "@/config/product-compliance";

export interface PostAuditPlantData {
  id: string;
  name: string;
  location: string;
  finishedGoodRows: FinishedGoodRow[];
  componentRows: ComponentDetailRow[];
  supplierRows: SupplierDetailRow[];
  pcrRows: PcrContentRow[];
  auditData?: FgSkuAuditData;
}

type Props = {
  registrationId: string;
  plants: PostAuditPlantData[];
  canManage: boolean;
  financialYear: string;
  urepTargets: UrepTarget[];
  canEditTargets: boolean;
  onTargetSaved: (target: UrepTarget) => void;
};

export default function PostAuditCheck({ registrationId, plants, canManage, financialYear, urepTargets, canEditTargets, onTargetSaved }: Props) {
  const [selectedPlantId, setSelectedPlantId] = useState(plants[0]?.id ?? "");
  const selectedPlant = plants.find((plant) => plant.id === selectedPlantId);

  return (
    <section className="mt-5 space-y-4" aria-label="Post audit check">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#172B24] dark:text-[#E7EEE9]">Post Audit Check</h2>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#AAB8B0]">
            Review the completed FG / SKU audit and add manager remarks by plant.
          </p>
        </div>
        <span className="text-xs font-medium text-[#5E7066] dark:text-[#AAB8B0]">
          {plants.length} {plants.length === 1 ? "plant" : "plants"}
        </span>
      </div>

      <Tabs items={[
        { key: "review", label: "Plant Review", children: (
          <div className="space-y-4">
            {plants.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#DCE7DF] bg-[#FAFCFA] px-4 py-8 text-center text-sm text-[#667085] dark:border-[#3A4A42] dark:bg-[#192720] dark:text-[#AAB8B0]">
                No plant details are available for post-audit review.
              </p>
            ) : (
              <>
                <div role="tablist" aria-label="Plants for post audit check" className="flex flex-wrap gap-2 rounded-xl bg-[#F4F7F5] p-2 dark:bg-[#192720]">
                  {plants.map((plant) => (
                    <button
                      key={plant.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedPlantId === plant.id}
                      onClick={() => setSelectedPlantId(plant.id)}
                      className={`kj-focus-ring rounded-lg px-4 py-2 text-sm font-semibold transition ${
                        selectedPlantId === plant.id
                          ? "bg-white text-[#276749] shadow-sm dark:bg-[#2A3A31] dark:text-[#9BD2AF]"
                          : "text-[#5E7066] hover:bg-white hover:text-[#276749] dark:text-[#B6C4BC] dark:hover:bg-[#26382F] dark:hover:text-[#9BD2AF]"
                      }`}
                    >
                      {plant.name}
                    </button>
                  ))}
                </div>
      
                {selectedPlant && (
                  <article className="overflow-hidden rounded-xl border border-[#DCE7DF] bg-white shadow-sm dark:border-[#354A40] dark:bg-[#213129]">
                    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EFEA] bg-[#FAFCFA] px-4 py-3 dark:border-[#354A40] dark:bg-[#26382F]">
                      <div>
                        <h3 className="text-sm font-semibold text-[#172B24] dark:text-[#E7EEE9]">{selectedPlant.name}</h3>
                        <p className="mt-0.5 text-xs text-[#667085] dark:text-[#AAB8B0]">{selectedPlant.location || "Plant Unit"}</p>
                      </div>
                      {!canManage && (
                        <span className="rounded-full bg-[#F4F7F5] px-3 py-1 text-[11px] font-medium text-[#667085] dark:bg-[#192720] dark:text-[#AAB8B0]">
                          Read-only view
                        </span>
                      )}
                    </header>
                    <div className="p-3 sm:p-4">
                      <FgSkuAuditTable
                        key={selectedPlant.id}
                        registrationId={registrationId}
                        plantId={selectedPlant.id}
                        finishedGoodRows={selectedPlant.finishedGoodRows}
                        componentRows={selectedPlant.componentRows}
                        supplierRows={selectedPlant.supplierRows}
                        pcrRows={selectedPlant.pcrRows}
                        initialData={selectedPlant.auditData}
                        readOnly={!canManage}
                        postAuditMode
                      />
                    </div>
                  </article>
                )}
              </>
            )}
          </div>
        ) },
        { key: "target", label: "Target", children: (
          <UrepTargetTable targets={urepTargets} plants={plants} onTargetSaved={onTargetSaved} financialYear={financialYear} canEdit={canEditTargets} />
        ) },
      ]} />
    </section>
  );
}
