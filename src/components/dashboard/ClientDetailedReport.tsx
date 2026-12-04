import Link from "next/link";
import type { ReactNode } from "react";
import { PIBO_CERTIFICATE_TYPES, type PiboContactDetails, type PiboOfficeAddress } from "@/config/pibo-registration";
import { LuArrowLeft, LuArrowUpRight, LuShieldCheck } from "react-icons/lu";
import { collectAudit } from "@/components/dashboard/ClientComplianceReport";
import ReportPdfButton from "@/components/dashboard/ReportPdfButton";
import type { AuditImage } from "@/components/dashboard/AuditImagePreview";
import type { ComponentSpend } from "@/components/dashboard/MaterialSpendTable";
import { buildSupplierSources, savedCtoRowsBySupplier } from "@/lib/supplier-cto";
import type { IPiboRegistration } from "@/models/PiboRegistration";

const sections = ["Company Details", "Industry-wise Details", "Category-wise Details", "Polymer-wise Details", "State-wise Details", "Supplier-wise Details", "Supplier CTO Check"];
const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const heading = "detailed-subheading mb-3 text-base font-bold text-[#334155] dark:text-indigo-100";
const empty = "text-sm text-slate-600 dark:text-slate-300";
const sectionId = (index: number) => `detail-section-${index + 1}`;

function ReportSection({ index, children }: { index: number; children: ReactNode }) {
  return (
    <section id={sectionId(index)} aria-labelledby={`${sectionId(index)}-title`} className="detailed-report-section scroll-mt-44 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-slate-900">
      <h2 id={`${sectionId(index)}-title`} className="detailed-section-title flex items-center gap-3 border-b border-indigo-100 pb-3 text-xl font-bold text-[#102653] dark:border-slate-700 dark:text-blue-100">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-sm font-extrabold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">{String(index + 1).padStart(2, "0")}</span>
        {sections[index]}
      </h2>
      {children}
    </section>
  );
}

function Table({ label, columns, rows }: { label: string; columns: string[]; rows: ReactNode[][] }) {
  if (!rows.length) return <p className={empty}>No records available.</p>;

  const numeric = (column: string) => /\(MT\)|(?:^| )amount$|^Recycled share$/.test(column);
  const total = rows.at(-1)?.[0] === "Total" ? rows.at(-1) : undefined;
  const body = total ? rows.slice(0, -1) : rows;

  return (
    <div className="detailed-table-frame overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
      <table aria-label={label} className={`w-full border-collapse text-left text-xs leading-relaxed tabular-nums ${columns.length >= 7 ? "detailed-wide-table min-w-[760px]" : ""}`}>
        {columns[0] === "Field" && <colgroup><col className="w-[34%]" /><col /></colgroup>}
        <thead className="bg-[#eef2ff] text-[#334155] dark:bg-slate-800 dark:text-slate-100">
          <tr>{columns.map((column) => <th key={column} scope="col" className={`px-3 py-2.5 font-bold ${numeric(column) ? "text-right" : ""}`}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {body.map((row, index) => (
            <tr key={index} className="border-t border-slate-200 even:bg-slate-50/70 dark:border-slate-700 dark:even:bg-slate-800/40">
              {row.map((cell, cellIndex) => cellIndex === 0
                ? <th key={cellIndex} scope="row" className="px-3 py-2.5 align-top font-semibold break-words">{cell ?? "—"}</th>
                : <td key={cellIndex} className={`px-3 py-2.5 align-top break-words ${numeric(columns[cellIndex]) ? "text-right" : ""}`}>{cell ?? "—"}</td>)}
            </tr>
          ))}
        </tbody>
        {total && <tfoot className="border-t border-indigo-200 bg-indigo-50 font-bold text-indigo-950 dark:border-slate-700 dark:bg-indigo-950 dark:text-indigo-100">
          <tr>{total.map((cell, index) => index === 0
            ? <th key={index} scope="row" className="px-3 py-2.5">{cell}</th>
            : <td key={index} className={`px-3 py-2.5 ${numeric(columns[index]) ? "text-right" : ""}`}>{cell}</td>)}</tr>
        </tfoot>}
      </table>
    </div>
  );
}

function fieldLabel(key: string) {
  const normalized = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/Upto/g, "up to");
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function recordFields(record: object, prefix = ""): [string, ReactNode][] {
  return Object.entries(record).flatMap(([key, value]): [string, ReactNode][] => {
    if (["id", "fileId", "fileName"].includes(key)) return [];
    const label = prefix + fieldLabel(key);
    if (value && typeof value === "object" && !Array.isArray(value)) return recordFields(value, `${label} · `);
    const display = Array.isArray(value) ? value.join(", ") : typeof value === "boolean" ? value ? "Yes" : "No" : value;
    return [[label, display !== "" && display != null ? String(display) : "—"]];
  });
}

function Records({ title, records, attachments }: { title: string; records: object[]; attachments?: ReactNode[] }) {
  return (
    <div className="space-y-2">
      <h3 className={heading}>{title}</h3>
      {!records.length && <p className={empty}>No records available.</p>}
      {records.map((record, index) => (
        <Table key={index} label={title} columns={["Field", "Recorded value"]}
          rows={[...recordFields(record), ...(attachments?.[index] ? [["Attachment", attachments[index]]] : [])]} />
      ))}
    </div>
  );
}

function ReportImage({ image, name }: { image: AuditImage; name: string }) {
  return (
    <figure className="detailed-report-image break-inside-avoid overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
      {/\.pdf$/i.test(image.name) ? (
        <a href={image.url} className="text-blue-700 underline dark:text-blue-300">Open attachment</a>
      ) : (
        // The protected image URL needs the signed-in browser's credentials.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image.url} alt={name} className="mx-auto h-40 w-full rounded-md bg-white object-contain" />
      )}
      <figcaption className="mt-2 border-t border-slate-200 pt-2 text-xs font-medium break-words dark:border-slate-700">{name}</figcaption>
    </figure>
  );
}

function SpendTable({ title, rows }: { title: string; rows: ComponentSpend[] }) {
  const totals = sumSpend(rows);
  return <Table label={title} columns={["Supplier", "SKU", "Component", "Purchase (MT)", "Recycled (MT)", "Virgin (MT)", "Recycled amount", "Virgin amount"]}
    rows={[...rows.map((row) => [
      row.supplier || "—", row.product || "—", row.component || "—", number.format(row.purchase),
      number.format(row.recycled), number.format(row.virgin), money.format(row.recycledAmount), money.format(row.virginAmount),
    ]), ...(rows.length ? [["Total", null, null, ...spendValues(totals).slice(0, 5)]] : [])]} />;
}

function FieldCard({ title, fields }: { title: string; fields: object }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
      <h3 className={heading}>{title}</h3>
      <dl className="space-y-2 text-xs">
        {recordFields(fields).map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2">
            <dt className="font-semibold text-slate-600 dark:text-slate-300">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function AddressCard({ title, address }: { title: string; address?: PiboOfficeAddress }) {
  const value = address && [address.line1, address.line2, address.line3, address.city, address.state, address.postalCode]
    .map((part) => part?.trim()).filter(Boolean).join(", ");
  return (
    <div className="rounded-lg border border-indigo-100 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
      <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-indigo-800 dark:text-indigo-200">{title}</h4>
      <p className="text-sm break-words">{value || "—"}</p>
    </div>
  );
}

function contactText(contact?: PiboContactDetails) {
  return contact ? [contact.name, contact.designation, contact.phone, contact.email].filter(Boolean).join(" · ") || null : null;
}

const spendColumns = ["Purchase (MT)", "Recycled (MT)", "Virgin (MT)", "Recycled amount", "Virgin amount", "Recycled share"];
const blankSpend = { purchase: 0, recycled: 0, virgin: 0, recycledAmount: 0, virginAmount: 0 };

function sumSpend(rows: readonly (typeof blankSpend)[]) {
  return rows.reduce((sum, row) => ({
    purchase: sum.purchase + row.purchase,
    recycled: sum.recycled + row.recycled,
    virgin: sum.virgin + row.virgin,
    recycledAmount: sum.recycledAmount + row.recycledAmount,
    virginAmount: sum.virginAmount + row.virginAmount,
  }), blankSpend);
}

function spendValues(row: typeof blankSpend) {
  return [number.format(row.purchase), number.format(row.recycled), number.format(row.virgin),
    money.format(row.recycledAmount), money.format(row.virginAmount),
    row.purchase > 0 ? `${number.format(row.recycled / row.purchase * 100)}%` : "—"];
}

function SpendTotals({ totals }: { totals: typeof blankSpend }) {
  return (
    <dl className="detailed-spend-totals grid grid-cols-2 gap-2 sm:grid-cols-5">
      {spendValues(totals).slice(0, 5).map((value, index) => (
        <div key={spendColumns[index]} className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-center dark:border-slate-700 dark:bg-slate-800">
          <dt className="text-xs font-medium">{spendColumns[index]}</dt>
          <dd className="mt-1 text-sm font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function invoiceMonth(date: string) {
  const text = date.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(text);
  const local = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(text);
  const year = Number(iso?.[1] ?? local?.[3]);
  const month = Number(iso?.[2] ?? local?.[2]);
  const day = Number(iso?.[3] ?? local?.[1]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, "0")}` : "undated";
}

const monthFormat = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
const monthLabel = (month: string) => month === "undated" ? "Undated" : monthFormat.format(new Date(`${month}-01T00:00:00Z`));

function MonthlyBars({ rows }: { rows: (typeof blankSpend & { month: string })[] }) {
  const byMonth = new Map<string, (typeof blankSpend)[]>();
  for (const row of rows) {
    const entries = byMonth.get(row.month) ?? [];
    entries.push(row);
    byMonth.set(row.month, entries);
  }
  const months = [...byMonth].map(([month, entries]) => ({ month, ...sumSpend(entries) }));
  return (
    <div className="detailed-month-bars grid gap-2 sm:grid-cols-3">
      {([["purchase", "Purchase (MT)", "bg-blue-600"], ["recycled", "Recycled (MT)", "bg-indigo-600"], ["virgin", "Virgin (MT)", "bg-violet-600"]] as const).map(([key, label, color]) => {
        const max = Math.max(0, ...months.map((month) => month[key]));
        return (
          <div key={key} className="rounded-lg border border-slate-200 p-2 dark:border-slate-700">
            <h4 className="mb-2 text-xs font-bold">{label}</h4>
            <dl className="space-y-1.5">
              {months.map((row) => (
                <div key={row.month} className="break-inside-avoid">
                  <div className="flex justify-between gap-2 text-[10px]"><dt>{monthLabel(row.month)}</dt><dd>{number.format(row[key])}</dd></div>
                  <div aria-hidden="true" className="mt-0.5 h-1 rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${max ? Math.max(0, row[key] / max * 100) : 0}%` }} />
                  </div>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
    </div>
  );
}


export default function ClientDetailedReport({ registration, registrationId }: {
  registration: IPiboRegistration;
  registrationId: string;
}) {
  const { basicInfo, address, documents, consents } = registration;
  const audit = collectAudit(registration, registrationId);
  const reportUrl = `/dashboard/client-connect/${encodeURIComponent(registrationId)}`;
  const registrationApi = `/api/pibo-registrations/${encodeURIComponent(registrationId)}`;
  const plantNames = new Map([...(consents?.cteDetails ?? []), ...(consents?.ctoDetails ?? [])].map((plant) => [plant.id, plant.plantName]));
  const componentLookup = new Map(audit.skuDetails.flatMap((sku) =>
    sku.components.map((component) => [JSON.stringify([sku.plantId, component.id]), { sku, component }] as const),
  ));
  const savedInputs = new Map(Object.entries(registration.productCompliance ?? {}).flatMap(([plantId, goods]) => {
    const components = new Map((registration.componentDetails?.[plantId] ?? []).map((row) => [row.id, row]));
    const purchases = new Map((registration.pcrContent?.[plantId] ?? []).map((row) => [row.id, row]));
    return goods.map((good) => [JSON.stringify([plantId, good.id]), {
      good, component: components.get(good.id), purchase: purchases.get(good.id),
    }] as const);
  }));
  const industries = [...audit.componentsByGroup.industry].sort(([a], [b]) => a.localeCompare(b)).map(([name, rows]) => {
    const records = new Map<string, { sku: (typeof audit.skuDetails)[number]; rows: ComponentSpend[] }>();
    for (const row of rows) {
      const item = componentLookup.get(row.id);
      if (!item) continue;
      const record = records.get(item.sku.id) ?? { sku: item.sku, rows: [] };
      record.rows.push(row);
      records.set(item.sku.id, record);
    }
    return { name, records: [...records.values()] };
  });
  const skuTotals = industries.flatMap(({ name, records }) => records.map(({ sku, rows }) => ({
    industry: name, sku, ...sumSpend(rows),
  })));
  const monthRows = industries.flatMap(({ name, records }) => records.flatMap(({ sku, rows }) => {
    const grouped = new Map<string, ComponentSpend[]>();
    for (const row of rows) {
      const purchase = savedInputs.get(row.id)?.purchase;
      if (!purchase?.purchaseQty?.trim()) continue;
      const month = invoiceMonth(purchase.dateOfInvoice ?? "");
      const entries = grouped.get(month) ?? [];
      entries.push(row);
      grouped.set(month, entries);
    }
    return [...grouped].map(([month, entries]) => ({ month, sku, industry: name, ...sumSpend(entries) }));
  })).sort((a, b) => a.month.localeCompare(b.month) || a.sku.code.localeCompare(b.sku.code));
  const companyFile = (key: string, id: string, label = "Open attachment") => id
    ? <a className="text-blue-700 underline dark:text-blue-300" href={`${registrationApi}/files/${encodeURIComponent(key)}?fileId=${encodeURIComponent(id)}`}>{label}</a>
    : "—";
  const cte = consents?.cteDetails ?? [];
  const cto = consents?.ctoDetails ?? [];
  const cteCapacity = consents?.cteProductionCapacity ?? [];
  const ctoCapacity = consents?.ctoProducts ?? [];
  const plantLabel = (name?: string) => name?.trim() || "Unspecified plant";
  const consentPlants = new Map([...cte, ...cto, ...cteCapacity, ...ctoCapacity]
    .map(({ plantName }) => [plantLabel(plantName).toLowerCase(), plantLabel(plantName)]));
  const certificates = documents?.certificates ?? [];
  const msme = documents?.msmeDetails ?? [];
  const supplierChecks = Object.entries(registration.supplierDetails ?? {}).flatMap(([plantId, rows]) => {
    const goods = new Map((registration.productCompliance?.[plantId] ?? []).map((row) => [row.id, row]));
    return rows.map((row) => {
      const good = goods.get(row.sourceComponentId);
      return [
        good?.supplierName || good?.supplierCode || "—", plantNames.get(plantId) || "—", good?.componentCode || "—",
        row.supplierStatus || "—", row.eprCertificateNumber || "—", row.foodGrade || "—",
        row.fssaiLicenseNumber || "—", row.fssaiValidUpto || "—",
      ];
    });
  });
  const ctoRows = Object.entries(registration.supplierCto ?? {}).flatMap(([plantId, rows]) => {
    const suppliers = buildSupplierSources(
      registration.productCompliance?.[plantId] ?? [],
      registration.componentDetails?.[plantId] ?? [],
      registration.supplierDetails?.[plantId] ?? [],
    );
    const uniqueRows = savedCtoRowsBySupplier(suppliers, rows);
    return [...uniqueRows].map(([supplierId, row]) => {
      const supplier = suppliers.get(supplierId);
      const url = `${registrationApi}/product-compliance/${encodeURIComponent(plantId)}/files/cto-${encodeURIComponent(row.id)}?fileId=${encodeURIComponent(row.ctoFileId)}`;
      return [
        supplier?.supplierName || "—", plantNames.get(plantId) || "—",
        supplier?.supplierStatus || "—",
        supplier?.supplierStatus === "Registered" ? "Approved" : row.registrationStatus || "—",
        row.ctoAvailability || "—",
        row.ctoPlantNo || "—", row.ctoPlantName || "—", row.ctoStartDate || "—", row.ctoValidUpto || "—",
        row.ctoFileId ? <a className="text-blue-700 underline dark:text-blue-300" href={url}>{row.ctoFileName || "Open attachment"}</a> : "—",
      ];
    });
  });

  return (
    <main className="client-detailed-print mx-auto max-w-[1440px] space-y-4 bg-slate-100 p-3 text-slate-900 sm:p-5 dark:bg-[#0F172A] dark:text-slate-100">
      <div className="sticky top-[72px] z-30 rounded-xl border border-slate-200 bg-white/95 shadow-sm backdrop-blur print:hidden dark:border-slate-700 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-700">
          <Link href={reportUrl} className="kj-focus-ring inline-flex items-center gap-2 rounded px-2 text-sm font-semibold text-[#102653] hover:underline dark:text-blue-100"><LuArrowLeft aria-hidden="true" /> Back to review</Link>
          <ReportPdfButton onLight />
        </div>
        <nav aria-label="Jump to report section" className="flex gap-1 overflow-x-auto px-3 py-2">
          {sections.map((section, index) => (
            <a key={section} href={`#${sectionId(index)}`} className="kj-focus-ring shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-900 dark:text-slate-300 dark:hover:bg-slate-800">
              {index + 1}. {section}
            </a>
          ))}
        </nav>
      </div>
      <section className="detailed-report-index overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="detailed-cover-banner flex items-start gap-4 bg-[#102653] p-6 text-white sm:p-9">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 text-indigo-200"><LuShieldCheck aria-hidden="true" className="size-7" /></span>
          <div>
            <p className="text-sm font-bold text-indigo-200">KAVACH Detailed Compliance Report</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{basicInfo.legalName}</h1>
            <p className="mt-2 text-sm text-slate-200">{[basicInfo.financialYear && `FY ${basicInfo.financialYear}`, basicInfo.piboCategory].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        <div className="detailed-index-body p-6 sm:p-8">
          <h2 className={heading}>Report Index</h2>
          <ol className="detailed-index-grid grid gap-2 sm:grid-cols-2">
            {sections.map((section, index) => (
              <li key={section}>
                <a href={`#${sectionId(index)}`} className="kj-focus-ring flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#102653] hover:bg-slate-50 dark:border-slate-700 dark:text-blue-100 dark:hover:bg-slate-800">
                  <span className="grid size-7 place-items-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">{index + 1}</span>
                  {section}<LuArrowUpRight aria-hidden="true" className="ml-auto size-4 print:hidden" />
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <ReportSection index={0}>
        <div className="detailed-identity-grid grid gap-3 lg:grid-cols-3">
          <FieldCard title="Company profile" fields={{
            legalName: basicInfo.legalName, tradeName: basicInfo.tradeName, companyGroupName: basicInfo.companyGroupName,
            companyType: basicInfo.companyType, financialYear: basicInfo.financialYear, piboCategory: basicInfo.piboCategory,
          }} />
          <FieldCard title="Authorised contact" fields={{ name: basicInfo.authorisedName, phone: basicInfo.authorisedPhone, email: basicInfo.authorisedEmail }} />
          <FieldCard title="Coordinating contact" fields={{ name: basicInfo.coordinatingName, phone: basicInfo.coordinatingPhone, email: basicInfo.coordinatingEmail }} />
        </div>
        <div>
          <h3 className={heading}>Address</h3>
          <div className="detailed-address-grid grid gap-3 sm:grid-cols-2">
            <AddressCard title="Registered address" address={address?.registered} />
            <AddressCard title="Communication address" address={address?.sameAsRegistered ? address.registered : address?.communication} />
          </div>
        </div>
        <Records title="MSME records" records={msme} attachments={msme.map((record) => companyFile(`msme-${record.id}`, record.fileId))} />
        <div>
          <h3 className={heading}>Company Documents</h3>
          <Table label="Company documents" columns={["Document type", "Certificate number", "Date", "Status"]}
            rows={certificates.map((record) => [
              PIBO_CERTIFICATE_TYPES.find((type) => type.id === record.type)?.label ?? record.type,
              record.certificateNumber || null, record.date || null,
              record.fileId ? companyFile(record.type, record.fileId, "Uploaded") : "Not uploaded",
            ])} />
        </div>
        <div className="space-y-3">
          <h3 className={heading}>CTE &amp; CTO/CCA Details</h3>
          {!consentPlants.size && <p className={empty}>No plant consent records available.</p>}
          {[...consentPlants].map(([key, name]) => {
            const forPlant = <T extends { plantName: string },>(records: T[]) =>
              records.filter((record) => plantLabel(record.plantName).toLowerCase() === key);
            const cteRecords = forPlant(cte);
            const ctoRecords = forPlant(cto);
            const contacts = [...cteRecords.map((record) => ["CTE", record.consentNumber, record] as const),
              ...ctoRecords.map((record) => ["CTO/CCA", record.consentOrderNumber, record] as const)]
              .filter(([, , record]) => contactText(record.factoryHead) || contactText(record.contactPerson));
            return (
              <div key={key} className="space-y-3 rounded-xl border border-indigo-100 p-3 dark:border-slate-700">
                <h4 className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">Plant Unit · {name}</h4>
                <div><h5 className="mb-1 text-xs font-bold">Consent to Establish (CTE)</h5>
                  <Table label={`${name} CTE details`} columns={["Consent no.", "Category", "Issue date", "Valid up to", "Location", "Address", "Attachment"]}
                    rows={cteRecords.map((record) => [record.consentNumber || null, record.category || null, record.issueDate || null,
                      record.validUpto || null, record.plantLocation || null, record.plantAddress || null, companyFile(`cte-${record.id}`, record.fileId)])} />
                </div>
                <div><h5 className="mb-1 text-xs font-bold">CTE Production Capacity</h5>
                  <Table label={`${name} CTE capacity`} columns={["No.", "Product name", "Capacity", "UOM"]}
                    rows={forPlant(cteCapacity).map((record, index) => [index + 1, record.productName || null, record.quantity || null, record.uom || null])} />
                </div>
                <div><h5 className="mb-1 text-xs font-bold">Consent to Operate / CCA (CTO)</h5>
                  <Table label={`${name} CTO details`} columns={["Type", "Industry", "Category", "Order no.", "Issue date", "Valid up to", "Location", "Address", "Attachment"]}
                    rows={ctoRecords.map((record) => [record.consentType || null, record.industryType || null, record.category || null,
                      record.consentOrderNumber || null, record.issueDate || null, record.validUpto || null, record.plantLocation || null,
                      record.plantAddress || null, companyFile(`cto-${record.id}`, record.fileId)])} />
                </div>
                <div><h5 className="mb-1 text-xs font-bold">CTO/CCA Products</h5>
                  <Table label={`${name} CTO products`} columns={["No.", "Product name", "Quantity", "UOM"]}
                    rows={forPlant(ctoCapacity).map((record, index) => [index + 1, record.productName || null, record.quantity || null, record.uom || null])} />
                </div>
                {contacts.length > 0 && <div><h5 className="mb-1 text-xs font-bold">Plant Contacts</h5>
                  <Table label={`${name} plant contacts`} columns={["Consent type", "Consent or order no.", "Factory head", "Contact person"]}
                    rows={contacts.map(([type, reference, record]) => [type, reference || null, contactText(record.factoryHead), contactText(record.contactPerson)])} />
                </div>}
              </div>
            );
          })}
        </div>
        <Records title="Additional plant details" records={consents?.additionalPlantDetails ?? []} />
        <Records title="Regulations covered" records={consents ? [{ regulations: consents.regulationsCovered, numberOfPlantLocations: consents.numberOfPlantLocations }] : []} />
        <Records title="Water regulations" records={consents?.waterRegulations ?? []} />
        <Records title="Air regulations" records={consents?.airRegulations ?? []} />
        <Records title="Hazardous waste regulations" records={consents?.hazardousWasteRegulations ?? []} />
      </ReportSection>
      <ReportSection index={1}>
        {!industries.length && <p className={empty}>No industry records available.</p>}
        <div className="detailed-industry-cards grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {industries.map(({ name, records }) => (
            <div key={name} className="overflow-hidden rounded-xl border border-indigo-100 dark:border-slate-700">
              <h3 className="bg-indigo-50 px-3 py-2 text-center text-sm font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">{name}</h3>
              <dl className="grid grid-cols-4 divide-x divide-slate-100 py-3 text-center dark:divide-slate-700">
                {[
                  ["Total SKUs", records.length, ""],
                  ["Compliant", records.filter(({ sku }) => sku.status === "Compliant").length, "text-indigo-700 dark:text-indigo-300"],
                  ["Non-compliant", records.filter(({ sku }) => sku.status === "Non-compliant").length, "text-red-700 dark:text-red-300"],
                  ["Pending", records.filter(({ sku }) => sku.status === "Pending audit").length, "text-amber-700 dark:text-amber-300"],
                ].map(([label, value, tone]) => <div key={label}><dt className="text-[10px]">{label}</dt><dd className={`text-lg font-bold ${tone}`}>{value}</dd></div>)}
              </dl>
            </div>
          ))}
        </div>
        {industries.map(({ name, records }) => records.map(({ sku, rows }) => {
          const goods = rows.map((row) => savedInputs.get(row.id)?.good).filter((good) => good !== undefined);
          const packSizes = [...new Set(goods.map((good) => [good.skuPackQuantity, good.skuUom].filter(Boolean).join(" ")).filter(Boolean))];
          const images = rows.flatMap((row) => {
            const component = componentLookup.get(row.id)?.component;
            const saved = savedInputs.get(row.id)?.component;
            return component?.image ? [{ id: row.id, image: component.image, caption: [component.code, component.description, saved?.polymerType].filter(Boolean).join(" / ") }] : [];
          });
          return (
            <article key={JSON.stringify([name, sku.id])} className="detailed-sku-page space-y-3">
              <h3 className="rounded-lg bg-indigo-50 px-4 py-2 text-base font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">{name}</h3>
              <div className="detailed-sku-profile grid items-start gap-3 sm:grid-cols-[2fr_1fr]">
                <FieldCard title="SKU details" fields={{
                  skuCode: sku.code, skuDescription: sku.description, packSize: packSizes.join(", "), clientPlant: sku.plant, complianceStatus: sku.status,
                }} />
                {sku.image && <ReportImage image={sku.image} name={`SKU ${sku.code || sku.description}`} />}
              </div>
              <Table label={`Components for ${sku.code}`}
                columns={["Component code", "Description", "Supplier", "Supplier state", "Supplier status", "Polymer", "Component polymer", "EPR category", "Thickness (microns)", "Compliance"]}
                rows={rows.map((row) => {
                  const component = componentLookup.get(row.id)?.component;
                  const saved = savedInputs.get(row.id)?.component;
                  return [component?.code || null, row.component || null, row.supplier || null, component?.supplierState || null,
                    component?.supplierStatus || null, saved?.polymerType || null, saved?.componentPolymer || null,
                    saved?.categoryOfEpr || null, saved?.thicknessMicron || null, component?.status || "Pending audit"];
                })} />
              {images.length > 0 && <div className="detailed-image-page space-y-3">
                <h4 className="rounded-lg bg-indigo-50 px-4 py-3 text-center text-lg font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
                  Component Images <span className="block text-xs">{name} / {sku.code || sku.description}</span>
                </h4>
                <div className="detailed-image-grid grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {images.map(({ id, image, caption }) => <ReportImage key={id} image={image} name={caption || "Component"} />)}
                </div>
              </div>}
            </article>
          );
        }))}
        {skuTotals.length > 0 && (
          <div className="detailed-sku-page space-y-3">
            <h3 className={heading}>SKU-wise Purchase Summary</h3>
            <SpendTotals totals={audit.total} />
            <Table label="SKU purchase totals" columns={["SKU code", "Product description", "Industry", ...spendColumns]}
              rows={[...skuTotals.map(({ sku, industry, ...totals }) => [sku.code || null, sku.description || null, industry, ...spendValues(totals)]),
                ["Total", null, null, ...spendValues(audit.total)]]} />
          </div>
        )}
        {monthRows.length > 0 && (
          <div className="detailed-sku-page space-y-3">
            <h3 className={heading}>Monthly Purchase by Invoice Date</h3>
            <MonthlyBars rows={monthRows} />
            <Table label="Monthly purchase by SKU" columns={["Invoice month", "SKU code", "Product description", "Industry", ...spendColumns]}
              rows={[...monthRows.map(({ month, sku, industry, ...totals }) => [monthLabel(month), sku.code || null, sku.description || null, industry, ...spendValues(totals)]),
                ["Total", null, null, null, ...spendValues(sumSpend(monthRows))]]} />
          </div>
        )}
      </ReportSection>
      {(["category", "polymer"] as const).map((group, index) => (
        <ReportSection key={group} index={index + 2}>
          {!audit.componentsByGroup[group].size && <p className={empty}>No records available.</p>}
          {[...audit.componentsByGroup[group]].sort(([a], [b]) => a.localeCompare(b)).map(([name, rows]) => (
            <div key={name}>
              <h3 className={heading}>{name}</h3>
              <SpendTable title={name} rows={rows} />
            </div>
          ))}
        </ReportSection>
      ))}
      <ReportSection index={4}>
        <Table label="State totals" columns={["State", "Suppliers", "SKUs", "Purchase (MT)", "Recycled (MT)", "Virgin (MT)"]}
          rows={[
            ...audit.stateRows.map((row) => [row.state, row.suppliers.length, row.skuCount, number.format(row.purchase), number.format(row.recycled), number.format(row.virgin)]),
            ...(audit.stateRows.length ? [["Total", audit.suppliers, audit.skuCount, ...spendValues(audit.total).slice(0, 3)]] : []),
          ]} />
        {audit.stateRows.map((row) => (
          <div key={row.state}>
            <h3 className={heading}>{row.state}</h3>
            <Table label={`${row.state} supplier records`} columns={["Supplier", "Registration status", "SKU", "Product", "Component", "Audit status"]}
              rows={row.suppliers.flatMap((supplier) => supplier.skus.flatMap((sku) => sku.components.map((component) =>
                [supplier.name, supplier.status, sku.code || "—", sku.description || "—", component.description || component.code || "—", component.status || "Pending audit"],
              )))} />
          </div>
        ))}
      </ReportSection>
      <ReportSection index={5}>
        <Table label="Supplier registrations" columns={["Supplier", "Client plant", "Component code", "Registration status", "EPR certificate", "Food grade", "FSSAI licence", "FSSAI valid up to"]}
          rows={supplierChecks} />
        {!audit.supplierRows.length && <p className={empty}>No supplier records available.</p>}
        {audit.supplierRows.map((supplier) => (
          <div key={supplier.id}>
            <h3 className={heading}>{supplier.name}</h3>
            <p className="mb-2 text-xs">{[supplier.status, ...supplier.states].join(" · ")}</p>
            <Table label={`${supplier.name} products`} columns={["SKU", "Product", "Component", "Client plant"]}
              rows={supplier.products.map((row) => [row.sku || "—", row.product || "—", row.component || "—", row.plant || "—"])} />
          </div>
        ))}
      </ReportSection>
      <ReportSection index={6}>
        <Table label="Supplier CTO Check" columns={["Supplier", "Client plant", "Supplier status", "Registration check", "CTO availability", "CTO plant no.", "CTO plant", "Start date", "Valid up to", "Attachment"]}
          rows={ctoRows} />
      </ReportSection>
    </main>
  );
}
