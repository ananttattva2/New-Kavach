import Link from "next/link";
import { LuBuilding2, LuCircleCheck, LuCircleX, LuClipboardList, LuFactory, LuFileBadge, LuIndianRupee, LuPackage, LuRecycle, LuShieldCheck, LuShoppingCart, LuTarget, LuUserCheck, LuUserX, LuUsers } from "react-icons/lu";
import type { ReactNode } from "react";
import AnimatedFigure from "@/components/dashboard/AnimatedFigure";
import ComplianceSummaryTable from "@/components/dashboard/ComplianceSummaryTable";
import ComplianceMetricCards from "@/components/dashboard/ComplianceMetricCards";
import MaterialSpendTable, { type ComponentSpend } from "@/components/dashboard/MaterialSpendTable";
import SupplierReportTable, { type SupplierReportRow } from "@/components/dashboard/SupplierReportTable";
import SkuDetailsTable, { type SkuDetail } from "@/components/dashboard/SkuDetailsTable";
import ComplianceBreakdownDialog from "@/components/dashboard/ComplianceBreakdownDialog";
import StateSupplierReport, { type StateSupplierRow } from "@/components/dashboard/StateSupplierReport";
import ReportPdfButton from "@/components/dashboard/ReportPdfButton";
import FinanceInsights from "@/components/dashboard/FinanceInsights";
import { emptyPrices, type MaterialPrices } from "@/lib/material-forecast";
import Breadcrumb from "@/components/dashboard/Breadcrumb";
import { DASHBOARD_MODULES } from "@/config/dashboard";
import { calcMonthlyPurchaseMT, calcRecycledQty, calcRecycledQrtAmount, calcVirginQty, calcVirginQtyAmount } from "@/lib/pcr-quantities";
import { calculateUrepQuantities, type UrepTarget } from "@/lib/urep-targets";
import type { IPiboRegistration } from "@/models/PiboRegistration";

const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });
const format = (value: number) => number.format(value);
const percent = (value: number, total: number) => total > 0 ? `${format(value / total * 100)}%` : "—";
const emptyVolumes = () => ({ purchase: 0, recycled: 0, virgin: 0, recycledAmount: 0, virginAmount: 0 });
type Volumes = ReturnType<typeof emptyVolumes>;
type SummaryGroup = Volumes & { suppliers: Set<string> };

function supplierRegistrationStatus(statuses: ReadonlySet<string>) {
  // Match the Supplier CTO check when component records disagree.
  if (statuses.has("Registered")) return "Registered";
  if (statuses.has("Unregistered")) return "Unregistered";
  return "Status unavailable";
}

export function collectAudit(registration: IPiboRegistration, registrationId: string) {
  const total = emptyVolumes();
  const prices = emptyPrices();
  const categoryPrices = new Map<string, MaterialPrices>();
  const polymerPrices = new Map<string, MaterialPrices>();
  const polymerCategoryPurchases = new Map<string, Map<string, number>>();
  const componentsByGroup = {
    category: new Map<string, ComponentSpend[]>(),
    polymer: new Map<string, ComponentSpend[]>(),
    industry: new Map<string, ComponentSpend[]>(),
  };
  const groups = {
    category: new Map<string, SummaryGroup>(),
    polymer: new Map<string, SummaryGroup>(),
    industry: new Map<string, SummaryGroup>(),
    state: new Map<string, SummaryGroup>(),
  };
  const stateDetails = new Map<string, {
    skus: Set<string>;
    suppliers: Map<string, { name: string; statuses: Set<string> }>;
    plantIds: Set<string>;
  }>();
  const plants = new Map([...(registration.consents?.cteDetails ?? []), ...(registration.consents?.ctoDetails ?? [])]
    .map((plant) => [plant.id, { id: plant.id, name: plant.plantName, location: plant.plantAddress || plant.plantLocation }]));
  const suppliers = new Map<string, { name: string; states: Set<string>; statuses: Set<string>; products: SupplierReportRow["products"] }>();
  const skuDetails: SkuDetail[] = [];
  let compliant = 0;
  let nonCompliant = 0;
  let purchaseRecords = 0;

  for (const [plantId, goods] of Object.entries(registration.productCompliance ?? {})) {
    const components = new Map((registration.componentDetails?.[plantId] ?? []).map((row) => [row.id, row]));
    const purchases = new Map((registration.pcrContent?.[plantId] ?? []).map((row) => [row.id, row]));
    const supplierDetails = new Map((registration.supplierDetails?.[plantId] ?? []).map((row) => [row.sourceComponentId, row]));
    const audit = new Map((registration.fgSkuAudit?.[plantId]?.componentRows ?? []).map((row) => [row.sourceComponentId, row.componentCompliance]));
    const skus = new Map<string, Pick<SkuDetail, "code" | "description" | "components" | "image">>();
    const spendRowsBySku = new Map<string, ComponentSpend[]>();
    const fileBase = `/api/pibo-registrations/${encodeURIComponent(registrationId)}/product-compliance/${encodeURIComponent(plantId)}/files`;

    for (const good of goods) {
      const sku = good.fgCode?.trim() || good.id;
      const record = skus.get(sku) ?? { code: good.fgCode?.trim() || "", description: "", components: [] };
      const component = components.get(good.id);
      record.description ||= good.fgDescription?.trim() || "";
      if (!record.image && good.productImageFileId) {
        record.image = {
          url: `${fileBase}/product-${encodeURIComponent(good.id)}?fileId=${encodeURIComponent(good.productImageFileId)}`,
          name: good.productImageName || "",
        };
      }
      record.components.push({
        id: good.id,
        code: component?.componentCode || good.componentCode || "",
        description: component?.componentDescription || good.componentDescription || "",
        status: audit.get(good.id),
        supplier: good.supplierName?.trim() || good.supplierCode?.trim() || "",
        supplierState: good.supplierState || "",
        supplierStatus: supplierDetails.get(good.id)?.supplierStatus,
        image: good.componentImageFileId ? {
          url: `${fileBase}/component-${encodeURIComponent(good.id)}?fileId=${encodeURIComponent(good.componentImageFileId)}`,
          name: good.componentImageName || "",
        } : undefined,
      });
      skus.set(sku, record);

      const state = good.supplierState?.trim() || "Unspecified";
      const supplier = good.supplierName?.trim().toLowerCase() || good.supplierCode?.trim().toLowerCase();
      const details = stateDetails.get(state) ?? {
        skus: new Set<string>(), suppliers: new Map<string, { name: string; statuses: Set<string> }>(), plantIds: new Set<string>(),
      };
      details.skus.add(JSON.stringify([plantId, sku]));
      details.plantIds.add(plantId);
      stateDetails.set(state, details);
      const supplierStatus = supplierDetails.get(good.id)?.supplierStatus;
      if (supplier) {
        const summary = suppliers.get(supplier) ?? {
          name: good.supplierName?.trim() || good.supplierCode?.trim() || supplier,
          states: new Set<string>(), statuses: new Set<string>(), products: [],
        };
        if (supplierStatus) summary.statuses.add(supplierStatus);
        if (state !== "Unspecified") summary.states.add(state);
        summary.products.push({
          id: JSON.stringify([plantId, good.id]), sku: good.fgCode || "", product: good.fgDescription || "",
          component: component?.componentDescription || good.componentDescription || good.componentCode || "",
          plant: plants.get(plantId)?.name ?? "",
        });
        suppliers.set(supplier, summary);
        const entry = details.suppliers.get(supplier) ?? {
          name: good.supplierName?.trim() || good.supplierCode?.trim() || supplier,
          statuses: new Set<string>(),
        };
        if (supplierStatus) entry.statuses.add(supplierStatus);
        details.suppliers.set(supplier, entry);
      }

      const purchase = purchases.get(good.id);
      if (purchase?.purchaseQty?.trim()) purchaseRecords++;
      const volumes: Volumes = purchase ? {
        purchase: calcMonthlyPurchaseMT(purchase),
        recycled: calcRecycledQty(purchase),
        virgin: calcVirginQty(purchase),
        recycledAmount: calcRecycledQrtAmount(purchase),
        virginAmount: calcVirginQtyAmount(purchase),
      } : emptyVolumes();

      const polymer = component?.polymerType?.trim() || component?.componentPolymer?.trim() || "Unspecified";
      const category = component?.categoryOfEpr?.trim() || "Unspecified";
      if (purchase) {
        const categoryBasis = categoryPrices.get(category) ?? emptyPrices();
        const polymerBasis = polymerPrices.get(polymer) ?? emptyPrices();
        for (const [material, rawRate, quantity] of [
          ["recycled", purchase.recycledRate, volumes.recycled],
          ["virgin", purchase.virginRate, volumes.virgin],
        ] as const) {
          const rate = Number.parseFloat(rawRate ?? "");
          if (!Number.isFinite(rate) || rate < 0 || quantity <= 0) continue;
          for (const basis of [prices[material], categoryBasis[material], polymerBasis[material]]) {
            basis.quantity += quantity;
            basis.amount += quantity * rate;
          }
        }
        categoryPrices.set(category, categoryBasis);
        polymerPrices.set(polymer, polymerBasis);
        const mix = polymerCategoryPurchases.get(polymer) ?? new Map<string, number>();
        mix.set(category, (mix.get(category) ?? 0) + volumes.purchase);
        polymerCategoryPurchases.set(polymer, mix);
      }
      const industry = good.industryCategory?.trim() || "Unspecified";
      const detail: ComponentSpend = {
        id: JSON.stringify([plantId, good.id]),
        supplier: good.supplierName?.trim() || good.supplierCode || "",
        product: good.fgCode?.trim() || good.fgDescription || "",
        component: component?.componentDescription?.trim() || good.componentDescription || good.componentCode || "",
        ...volumes,
      };
      const spendRows = spendRowsBySku.get(sku) ?? [];
      spendRows.push(detail);
      spendRowsBySku.set(sku, spendRows);
      for (const [dimension, name] of [["category", category], ["polymer", polymer], ["industry", industry]] as const) {
        const byName = componentsByGroup[dimension];
        const members = byName.get(name) ?? [];
        members.push(detail);
        byName.set(name, members);
      }

      addVolumes(total, volumes);
      for (const [group, label] of [
        [groups.category, category],
        [groups.polymer, polymer],
        [groups.industry, industry],
        [groups.state, state],
      ] as const) {
        const summary = group.get(label) ?? { ...emptyVolumes(), suppliers: new Set<string>() };
        addVolumes(summary, volumes);
        if (supplier) summary.suppliers.add(supplier);
        group.set(label, summary);
      }
    }

    for (const [sku, record] of skus) {
      for (const row of spendRowsBySku.get(sku) ?? []) row.skuImage = record.image;
      const statuses = record.components.map((component) => component.status);
      const status = statuses.includes("Non-Compliant") ? "Non-compliant"
        : statuses.every((value) => value === "Compliant") ? "Compliant" : "Pending audit";
      if (status === "Non-compliant") nonCompliant++;
      if (status === "Compliant") compliant++;
      skuDetails.push({
        ...record, id: JSON.stringify([plantId, sku]), plantId, status,
        plant: plants.get(plantId)?.name ?? "",
      });
    }
  }

  const supplierRows: SupplierReportRow[] = [...suppliers].map(([id, { name, states, statuses, products }]) => ({
    id, name, states: [...states].sort(), products,
    status: supplierRegistrationStatus(statuses),
  })).sort((a, b) => a.name.localeCompare(b.name));
  const registered = supplierRows.filter((row) => row.status === "Registered").length;
  const unregistered = supplierRows.filter((row) => row.status === "Unregistered").length;
  const skusByStateSupplier = new Map<string, SkuDetail[]>();
  for (const sku of skuDetails) {
    const componentsBySupplier = new Map<string, SkuDetail["components"]>();
    for (const component of sku.components) {
      const supplier = component.supplier.trim().toLowerCase();
      if (!supplier) continue;
      const key = JSON.stringify([component.supplierState.trim() || "Unspecified", supplier]);
      const components = componentsBySupplier.get(key) ?? [];
      components.push(component);
      componentsBySupplier.set(key, components);
    }
    for (const [key, components] of componentsBySupplier) {
      const rows = skusByStateSupplier.get(key) ?? [];
      rows.push({ ...sku, components });
      skusByStateSupplier.set(key, rows);
    }
  }
  const stateRows: StateSupplierRow[] = [...groups.state].sort(([a], [b]) => a.localeCompare(b)).map(([state, volumes]) => {
    const details = stateDetails.get(state)!;
    return {
      state,
      purchase: volumes.purchase,
      recycled: volumes.recycled,
      virgin: volumes.virgin,
      skuCount: details.skus.size,
      suppliers: [...details.suppliers].map(([id, { name, statuses }]) => ({
        id, name, skus: skusByStateSupplier.get(JSON.stringify([state, id])) ?? [], status: supplierRegistrationStatus(statuses),
      })).sort((a, b) => a.name.localeCompare(b.name)),
      plants: [...details.plantIds].flatMap((id) => {
        const plant = plants.get(id);
        return plant?.name ? [plant] : [];
      }),
    };
  });
  return { total, groups, prices, categoryPrices, polymerPrices, polymerCategoryPurchases, componentsByGroup, stateRows, supplierRows, purchaseRecords, skuDetails, skuCount: skuDetails.length, compliant, nonCompliant, suppliers: suppliers.size, registered, unregistered };
}

function addVolumes(total: Volumes, row: Volumes) {
  total.purchase += row.purchase;
  total.recycled += row.recycled;
  total.virgin += row.virgin;
  total.recycledAmount += row.recycledAmount;
  total.virginAmount += row.virginAmount;
}

const panelTones = {
  profile: "border-[#dce5ef] bg-[#ebf1f7] text-[#243f60] dark:border-[#304263] dark:bg-[#202f49] dark:text-blue-100",
  performance: "border-[#e0e7ff] bg-[#eef2ff] text-[#334155] dark:border-[#4338ca] dark:bg-[#1e293b] dark:text-indigo-100",
  breakdown: "border-[#e9e3da] bg-[#f3f0eb] text-[#514438] dark:border-[#51463d] dark:bg-[#362f29] dark:text-stone-100",
};

function Panel({ title, icon, action, tone = "profile", children }: {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  tone?: keyof typeof panelTones;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <header className={`flex items-center gap-2 border-b px-4 py-3 text-sm font-bold ${panelTones[tone]}`}>
        <h2 className="flex items-center gap-2">{icon}{title}</h2>{action && <div className="ml-auto print:hidden">{action}</div>}
      </header>
      {children}
    </section>
  );
}

function Fields({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="space-y-2 text-[13px]">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[minmax(64px,auto)_1fr] gap-2">
          <dt className="font-semibold text-slate-600 dark:text-slate-300">{label}</dt>
          <dd className="min-w-0 break-words text-right font-medium">{value || <span className="text-slate-400">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

function Breakdown({ label, rows, showSuppliers, hasPurchases }: {
  label: string;
  rows: Map<string, SummaryGroup>;
  showSuppliers?: boolean;
  hasPurchases: boolean;
}) {
  return <ComplianceSummaryTable label={label} showSuppliers={showSuppliers} hasPurchases={hasPurchases}
    rows={[...rows].sort(([a], [b]) => a.localeCompare(b)).map(([name, { suppliers, purchase, recycled, virgin }]) =>
      ({ name, suppliers: suppliers.size, purchase, recycled, virgin }),
    )} />;
}

export default function ClientComplianceReport({ registration, registrationId, canViewAudit, urepTargets }: {
  registration: IPiboRegistration;
  registrationId: string;
  canViewAudit: boolean;
  urepTargets: UrepTarget[];
}) {
  const { basicInfo, address, documents, consents } = registration;
  const waste = DASHBOARD_MODULES.find((item) => item.id === (registration.wasteModule ?? "plastic-waste"));
  const certificates = new Map(documents?.certificates?.map((record) => [record.type, record]));
  const msme = [...(documents?.msmeDetails ?? [])].sort((a, b) => (b.year ?? "").localeCompare(a.year ?? ""))[0];
  const location = address?.registered ?? address?.communication;
  const plantNames = [...new Set([
    ...(consents?.cteDetails ?? []), ...(consents?.ctoDetails ?? []),
  ].map((plant) => plant.plantName.trim()).filter(Boolean))];
  const audit = collectAudit(registration, registrationId);
  const { total, groups } = audit;
  const financeTargets = new Map<string, number>(urepTargets.filter((row) => row.year === basicInfo.financialYear)
    .map((row) => [row.category, row.targetValue]));
  const financeCategories = [...new Set([...financeTargets.keys(), ...groups.category.keys()])].map((name) => ({
    name,
    purchased: groups.category.get(name)?.purchase ?? 0,
    recycled: groups.category.get(name)?.recycled ?? 0,
    targetPercent: financeTargets.get(name) ?? null,
    prices: audit.categoryPrices.get(name) ?? emptyPrices(),
  }));
  const financePolymers = [...groups.polymer].sort(([a], [b]) => a.localeCompare(b)).map(([name, volumes]) => {
    const mixTarget = calculateUrepQuantities(audit.polymerCategoryPurchases.get(name) ?? [], urepTargets, basicInfo.financialYear);
    return {
      name,
      purchased: volumes.purchase,
      recycled: volumes.recycled,
      targetPercent: mixTarget && volumes.purchase > 0 ? mixTarget.recycled / volumes.purchase * 100 : null,
      prices: audit.polymerPrices.get(name) ?? emptyPrices(),
    };
  });
  const recordedSpendComplete = Math.abs(total.recycled - audit.prices.recycled.quantity) < 1e-6
    && Math.abs(total.virgin - audit.prices.virgin.quantity) < 1e-6;
  const hasPurchases = audit.purchaseRecords > 0;
  const targets = hasPurchases
    ? calculateUrepQuantities([...groups.category].map(([category, volumes]) => [category, volumes.purchase]), urepTargets, basicInfo.financialYear)
    : null;
  const quantity = (value: number) => hasPurchases ? format(value) : "—";
  const metrics = [
    ["Total SKUs", audit.skuCount, LuPackage, "navy", "all"],
    ["Compliant SKUs", audit.compliant, LuCircleCheck, "indigo", "Compliant"],
    ["Non-compliant SKUs", audit.nonCompliant, LuCircleX, "red", "Non-compliant"],
    ["Total suppliers", audit.suppliers, LuUsers, "blue", "suppliers"],
    ["Registered suppliers", audit.registered, LuUserCheck, "indigo", "Registered"],
    ["Unregistered suppliers", audit.unregistered, LuUserX, "red", "Unregistered"],
    ["Annual purchase (MT)", hasPurchases ? total.purchase : "—", LuShoppingCart, "blue"],
    ["Recycled target qty (MT)", targets ? targets.recycled : "Unavailable", LuRecycle, "indigo"],
    ["Virgin target qty (MT)", targets ? targets.virgin : "Unavailable", LuTarget, "blue"],
    ["Recycled amount (₹)", hasPurchases ? total.recycledAmount : "—", LuIndianRupee, "indigo"],
    ["Virgin amount (₹)", hasPurchases ? total.virginAmount : "—", LuIndianRupee, "blue"],
  ] as const;
  const metricTones = {
    navy: "bg-slate-100 text-[#102653] dark:bg-slate-700 dark:text-blue-100",
    indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200",
    red: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  };

  return (
    <main className="client-compliance-print mx-auto max-w-[1780px] space-y-4 bg-slate-100 px-3 py-5 text-slate-900 sm:px-5 dark:bg-[#0F172A] dark:text-slate-100">
      <div className="print:hidden"><Breadcrumb items={[{ label: "Client Connect", href: "/dashboard/client-connect" }, { label: "Compliance Summary" }]} /></div>
      <div className="space-y-3" aria-label="Client compliance summary">
        <header className="report-banner grid items-center gap-4 rounded-2xl bg-[#102653] bg-linear-to-br from-[#102653] to-[#16384d] p-5 text-white shadow-sm sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-6">
          <span className="grid size-12 place-items-center rounded-xl bg-white/10 text-indigo-200">
            <LuShieldCheck aria-hidden="true" className="size-7" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wide text-indigo-200">KAVACH Compliance Report</p>
            <h1 className="mt-1 break-words text-xl font-extrabold tracking-tight lg:text-2xl">{basicInfo.legalName}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              {basicInfo.financialYear && <span className="rounded-md bg-indigo-300/15 px-2 py-1 font-bold text-indigo-100">FY {basicInfo.financialYear}</span>}
              {basicInfo.piboCategory && <span className="text-slate-200">{basicInfo.piboCategory}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <ReportPdfButton />
            {canViewAudit && <Link href={`/dashboard/client-connect/${encodeURIComponent(registrationId)}/detailed-report`}
              className="kj-focus-ring inline-flex min-h-10 items-center rounded-xl border border-white/25 bg-white/10 px-3 text-sm font-semibold text-white! hover:bg-white/20">
              Detailed Report PDF
            </Link>}
          </div>
        </header>

        <section aria-label="Client profile" className="report-profile grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <Panel title="Company Overview" icon={<LuBuilding2 aria-hidden="true" className="size-4 opacity-80" />}>
            <div className="px-4 py-3">
              <div className="min-w-0 flex-1"><Fields rows={[
                ["Trade name", basicInfo.tradeName], ["Entity type", basicInfo.piboCategory], ["Waste type", waste?.title],
                ["Authorised person", basicInfo.authorisedName], ["Location", [location?.city, location?.state].filter(Boolean).join(", ")],
              ]} /></div>
            </div>
          </Panel>
          <Panel title="Key Registrations" icon={<LuClipboardList aria-hidden="true" className="size-4 opacity-80" />}>
            <div className="px-4 py-3">
              <div className="min-w-0 flex-1"><Fields rows={[
                ["CIN", certificates.get("cin")?.certificateNumber], ["PAN", certificates.get("pan")?.certificateNumber],
                ["GST", certificates.get("gst")?.certificateNumber],
                ["EPR", certificates.get("epr")?.certificateNumber || (certificates.get("epr")?.fileId ? "Uploaded" : "")],
              ]} /></div>
            </div>
          </Panel>
          <Panel title="Plant Details" icon={<LuFactory aria-hidden="true" className="size-4 opacity-80" />}>
            <div className="px-4 py-3">
              <div className="min-w-0 flex-1 space-y-3">
                {plantNames.length ? plantNames.map((plant) => {
                  const cte = consents?.cteDetails?.find((item) => item.plantName.trim() === plant);
                  const cto = consents?.ctoDetails?.find((item) => item.plantName.trim() === plant);
                  const ctoProducts = consents?.ctoProducts?.filter((item) => item.plantName.trim() === plant) ?? [];
                  const cteProducts = consents?.cteProductionCapacity?.filter((item) => item.plantName.trim() === plant) ?? [];
                  const capacity = (ctoProducts.length ? ctoProducts : cteProducts)
                    .map((item) => [item.productName, [item.quantity, item.uom].filter(Boolean).join(" ")].filter(Boolean).join(" · "))
                    .join(", ");
                  const investment = consents?.additionalPlantDetails?.find((item) => item.plantName.trim() === plant)?.totalCapitalInvestment;
                  return <Fields key={plant} rows={[["Plant", plant], ["CTE valid to", cte?.validUpto], ["CTO valid to", cto?.validUpto], ["Capacity", capacity], ["Investment", investment]]} />;
                }) : <p className="text-xs text-slate-600 dark:text-slate-300">No plant details recorded.</p>}
              </div>
            </div>
          </Panel>
          <Panel title="MSME Status" icon={<LuFileBadge aria-hidden="true" className="size-4 opacity-80" />}>
            <div className="px-4 py-3"><Fields rows={[
              ["Year", msme?.year], ["Status", msme?.status], ["Activity", msme?.majorActivity],
              ["Udyam no.", msme?.udyamNumber], ["Turnover", msme?.turnover],
            ]} /></div>
          </Panel>
        </section>

        {canViewAudit && <>
          <div className="report-performance grid gap-3 xl:grid-cols-[2fr_3fr]">
            <Panel tone="performance" title={`Target vs Achieved${basicInfo.financialYear ? ` · FY ${basicInfo.financialYear}` : ""}`}>
              <div className="grid gap-2 p-3 sm:grid-cols-2">
                {([["Recycled", total.recycled, targets?.recycled, "bg-indigo-50 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100"], ["Virgin", total.virgin, targets?.virgin, "bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100"]] as const).map(([label, value, target, color]) => (
                  <div key={label} className={`${color} rounded-lg p-3`}>
                    <h3 className="text-xs font-bold uppercase">{label} material</h3>
                    <p className="my-2 text-2xl font-bold leading-tight tabular-nums">{quantity(value)}{hasPurchases && <span className="ml-1 text-sm">MT</span>}</p>
                    {total.purchase > 0 && (
                      <div aria-hidden="true" className="mb-3 h-2 overflow-hidden rounded-full bg-slate-300/60 dark:bg-slate-700">
                        <div className={label === "Recycled" ? "h-full bg-indigo-600" : "h-full bg-blue-600"}
                          style={{ width: `${Math.max(0, Math.min(100, value / total.purchase * 100))}%` }} />
                      </div>
                    )}
                    <Fields rows={[
                      ["Purchase share", percent(value, total.purchase)],
                      ["Target", target === undefined ? "Unavailable" : `${format(target)} MT`],
                      ["Target achieved", target === undefined ? "—" : percent(value, target)],
                    ]} />
                  </div>
                ))}
              </div>
            </Panel>
            <Panel tone="profile" title="Summary Dashboard">
              <div className="@container">
                <div className="report-metrics grid grid-cols-2 gap-2 p-3 @min-[520px]:grid-cols-12">
                  {metrics.map(([label, value, MetricIcon, tone, filter], index) => {
                    const figures = (
                      <>
                        <span className="report-metric-label block text-center text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>
                        <span className="report-metric-value mt-1.5 flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center font-extrabold tabular-nums text-[#102653] dark:text-blue-100">
                          <span className={`report-metric-icon grid size-7 shrink-0 place-items-center rounded-full ${metricTones[tone]}`}>
                            <MetricIcon aria-hidden="true" className="size-4" />
                          </span>
                          <span className="min-w-0 break-words"><AnimatedFigure value={value} /></span>
                        </span>
                      </>
                    );
                    return (
                      <div key={label} className={`min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/60 ${index >= 8 ? "@min-[520px]:col-span-4" : "@min-[520px]:col-span-3"}`}>
                        {filter ? (
                          <ComplianceBreakdownDialog title={filter === "all" ? "SKU Details" : filter === "suppliers" ? "Supplier Details" : label}
                            company={basicInfo.legalName} year={basicInfo.financialYear} trigger={figures}>
                            {filter === "suppliers" || filter === "Registered" || filter === "Unregistered"
                              ? <SupplierReportTable rows={audit.supplierRows.filter((row) => filter === "suppliers" || row.status === filter)} />
                              : <SkuDetailsTable rows={audit.skuDetails.filter((row) => filter === "all" || row.status === filter)} />}
                          </ComplianceBreakdownDialog>
                        ) : <div className="px-2 py-2.5">{figures}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </Panel>
          </div>
          <div className="report-breakdowns grid gap-3 lg:grid-cols-2">
            {([
              { title: "Category-wise Summary", label: "EPR category", countLabel: "Categories with records", rows: groups.category, dimension: "Category", group: "category" },
              { title: "Polymer-wise Summary", label: "Polymer", countLabel: "Polymers with records", rows: groups.polymer, dimension: "Polymer", group: "polymer" },
              { title: "Industry-wise Summary", label: "Industry category", countLabel: "Industries with records", rows: groups.industry, dimension: "Industry", group: "industry" },
            ] as const).map(({ title, label, countLabel, rows, dimension, group }) => (
              <Panel key={title} tone="breakdown" title={title} action={
                <ComplianceBreakdownDialog title={title} company={basicInfo.legalName} year={basicInfo.financialYear} metrics={
                  <ComplianceMetricCards values={[
                    [countLabel, [...rows.keys()].filter((name) => name !== "Unspecified").length],
                    ["Suppliers", audit.suppliers],
                    ["Total SKUs", audit.skuCount],
                    ["Annual purchase (MT)", quantity(total.purchase)],
                    ["Recycled (MT)", quantity(total.recycled)],
                    ["Virgin (MT)", quantity(total.virgin)],
                  ]} />
                }>
                  <MaterialSpendTable dimension={dimension} rows={[...rows.entries()]
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([name, { recycled, recycledAmount, virgin, virginAmount }]) => ({
                      name, recycled, recycledAmount, virgin, virginAmount,
                      components: audit.componentsByGroup[group].get(name) ?? [],
                    }))} />
                </ComplianceBreakdownDialog>
              }>
                <Breakdown label={label} rows={rows} hasPurchases={hasPurchases} />
              </Panel>
            ))}
            <Panel tone="breakdown" title="State-wise Supplier Summary" action={
              <StateSupplierReport rows={audit.stateRows} company={basicInfo.legalName} year={basicInfo.financialYear}
                totals={{ suppliers: audit.suppliers, skuCount: audit.skuCount, purchase: total.purchase, recycled: total.recycled, virgin: total.virgin }} />
            }><Breakdown label="State" rows={groups.state} showSuppliers hasPurchases={hasPurchases} /></Panel>
          </div>
          <FinanceInsights key={registrationId} year={basicInfo.financialYear} categories={financeCategories} polymers={financePolymers}
            prices={audit.prices} actualSpend={hasPurchases || financeCategories.length ? audit.prices.recycled.amount + audit.prices.virgin.amount : null}
            recordedSpendComplete={recordedSpendComplete} />
        </>}

      </div>
    </main>
  );
}
