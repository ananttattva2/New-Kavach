"use client";

import { DownloadOutlined, EyeOutlined, SaveOutlined, SendOutlined, UndoOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Input, message, Modal, Select, Table, Tag, type TableColumnsType } from "antd";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  COMPLIANCE_STATUS_OPTIONS,
  FG_SKU_AUDIT_EXCEL_HEADERS,
  type ComponentDetailRow,
  type FinishedGoodRow,
  type FgSkuAuditData,
  type FgSkuAuditRow,
  type FgSkuSkuExtra,
  type PcrContentRow,
  type SupplierDetailRow,
} from "@/config/product-compliance";

type Props = {
  registrationId: string;
  plantId: string;
  finishedGoodRows: FinishedGoodRow[];
  componentRows: ComponentDetailRow[];
  supplierRows: SupplierDetailRow[];
  pcrRows: PcrContentRow[];
  initialData?: FgSkuAuditData;
  readOnly?: boolean;
  postAuditMode?: boolean;
};

type ComponentIdentity = {
  sourceComponentId: string;
  fgCode: string;
  fgDescription: string;
  industryCategory: string;
  productImageFileId: string;
  productImageName: string;
  componentCode: string;
  componentDescription: string;
  componentImageFileId: string;
  componentImageName: string;
  supplierName: string;
  supplierStatus: "Registered" | "Unregistered";
  eprCertificateNumber: string;
  polymerType: string;
  componentPolymer: string;
  categoryOfEpr: string;
  categoryIiType: string;
  containerCapacity: string;
  monolayerMultilayer: string;
  thicknessMicron: string;
  recycledQty: number;
  monthlyPurchaseMT: number;
};

type JoinedAuditRow = FgSkuAuditRow & ComponentIdentity;

const fieldClassName = "min-w-0 text-xs";
const selectOptions = (items: readonly string[]) => items.map((value) => ({ label: value, value }));

const COUNT_BASED_UOMS = new Set(["Nos", "Pcs", "Units", "Roll"]);
const num = (value: string) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const formatNumber = (value: number) => {
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round(value * 1000) / 1000;
  return String(rounded);
};

function calcMonthlyPurchaseMT(row: PcrContentRow): number {
  const qty = num(row.purchaseQty);
  if (!qty) return 0;
  if (row.uom === "KG") return qty / 1000;
  if (row.uom === "MT") return qty;
  if (COUNT_BASED_UOMS.has(row.uom)) {
    const ppw = num(row.perPieceWeight);
    const totalInPpwUnit = qty * ppw;
    const totalKg = row.ppwUom === "GM" ? totalInPpwUnit / 1000 : totalInPpwUnit;
    return totalKg / 1000;
  }
  return 0;
}

function emptyAuditRow(id: string, sourceComponentId: string): FgSkuAuditRow {
  return {
    id,
    sourceComponentId,
    componentCompliance: "Compliant",
    auditorRemarks: "",
    additionalDocumentFileId: "",
    additionalDocumentFileName: "",
    managerRemarks: "",
  };
}

function hydrateAuditRow(row: FgSkuAuditRow): FgSkuAuditRow {
  return {
    ...emptyAuditRow(row.id, row.sourceComponentId),
    ...row,
    auditorRemarks: row.auditorRemarks ?? "",
    additionalDocumentFileId: row.additionalDocumentFileId ?? "",
    additionalDocumentFileName: row.additionalDocumentFileName ?? "",
    managerRemarks: row.managerRemarks ?? "",
  };
}

function emptySkuExtra(): FgSkuSkuExtra {
  return { additionalDocumentFileId: "", additionalDocumentFileName: "", additionalDocumentFileKey: "", managerRemarks: "" };
}

function hydrateSkuExtra(extra: Partial<FgSkuSkuExtra> | undefined): FgSkuSkuExtra {
  return { ...emptySkuExtra(), ...(extra ?? {}) };
}

// Build the full identity for each component by joining FG, component, supplier, and PCR rows.
function buildComponentIdentities(
  finishedGoodRows: FinishedGoodRow[],
  componentRows: ComponentDetailRow[],
  supplierRows: SupplierDetailRow[],
  pcrRows: PcrContentRow[],
): ComponentIdentity[] {
  const compById = new Map(componentRows.map((row) => [row.id, row]));
  const supplierByComponent = new Map(supplierRows.map((row) => [row.sourceComponentId, row]));
  const pcrById = new Map(pcrRows.map((row) => [row.id, row]));

  return finishedGoodRows.map((fg) => {
    const comp = compById.get(fg.id);
    const supplier = supplierByComponent.get(fg.id);
    const pcr = pcrById.get(fg.id);
    const monthlyPurchaseMT = pcr ? calcMonthlyPurchaseMT(pcr) : 0;
    const recycledQty = pcr ? monthlyPurchaseMT * num(pcr.recycledPercent) : 0;
    return {
      sourceComponentId: fg.id,
      fgCode: fg.fgCode,
      fgDescription: fg.fgDescription,
      industryCategory: fg.industryCategory,
      productImageFileId: fg.productImageFileId,
      productImageName: fg.productImageName,
      componentCode: fg.componentCode,
      componentDescription: fg.componentDescription,
      componentImageFileId: fg.componentImageFileId,
      componentImageName: fg.componentImageName,
      supplierName: fg.supplierName,
      supplierStatus: supplier?.supplierStatus ?? "Unregistered",
      eprCertificateNumber: supplier?.eprCertificateNumber ?? "",
      polymerType: comp?.polymerType ?? "",
      componentPolymer: comp?.componentPolymer ?? "",
      categoryOfEpr: comp?.categoryOfEpr ?? "",
      categoryIiType: comp?.categoryIiType ?? "",
      containerCapacity: comp?.containerCapacity ?? "",
      monolayerMultilayer: comp?.monolayerMultilayer ?? "",
      thicknessMicron: comp?.thicknessMicron ?? "",
      recycledQty,
      monthlyPurchaseMT,
    };
  });
}

export default function FgSkuAuditTable({
  registrationId,
  plantId,
  finishedGoodRows,
  componentRows,
  supplierRows,
  pcrRows,
  initialData,
  readOnly = false,
  postAuditMode = false,
}: Props) {
  const router = useRouter();
  const componentIdentities = useMemo(
    () => buildComponentIdentities(finishedGoodRows, componentRows, supplierRows, pcrRows),
    [finishedGoodRows, componentRows, supplierRows, pcrRows],
  );

  const identityById = useMemo(
    () => new Map(componentIdentities.map((ci) => [ci.sourceComponentId, ci])),
    [componentIdentities],
  );

  const [componentRowsState, setComponentRowsState] = useState<FgSkuAuditRow[]>(() =>
    (initialData?.componentRows ?? []).map(hydrateAuditRow),
  );
  const [skuExtras, setSkuExtras] = useState<Record<string, FgSkuSkuExtra>>(() => {
    const initial = initialData?.skuExtras ?? {};
    const hydrated: Record<string, FgSkuSkuExtra> = {};
    for (const [key, value] of Object.entries(initial)) hydrated[key] = hydrateSkuExtra(value);
    return hydrated;
  });
  const [savedRows, setSavedRows] = useState<FgSkuAuditRow[]>(() => componentRowsState);
  const [savedSkuExtras, setSavedSkuExtras] = useState<Record<string, FgSkuSkuExtra>>(() => skuExtras);
  const [saving, setSaving] = useState(false);
  const [messageApi, messageContext] = message.useMessage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingUpload = useRef<{ kind: "component" | "sku"; rowId?: string; fgCode?: string } | null>(null);

  // Ensure every component has an audit row.
  const joinedRows = useMemo<JoinedAuditRow[]>(() => {
    const bySource = new Map(componentRowsState.map((row) => [row.sourceComponentId, row]));
    return componentIdentities.map((ci) => {
      const audit = bySource.get(ci.sourceComponentId) ?? emptyAuditRow(crypto.randomUUID(), ci.sourceComponentId);
      return { ...ci, ...audit };
    });
  }, [componentIdentities, componentRowsState]);

  // Group components by SKU (fgCode).
  const skuGroups = useMemo(() => {
    const groups = new Map<string, JoinedAuditRow[]>();
    for (const row of joinedRows) {
      const key = row.fgCode || row.sourceComponentId;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    }
    return Array.from(groups.entries()).map(([fgCode, components]) => ({ fgCode, components }));
  }, [joinedRows]);

  function skuCompliance(components: JoinedAuditRow[]): "Compliant" | "Non-Compliant" {
    return components.some((c) => c.componentCompliance === "Non-Compliant") ? "Non-Compliant" : "Compliant";
  }

  function skuRemarks(components: JoinedAuditRow[]): string {
    const parts = components
      .filter((c) => c.auditorRemarks.trim())
      .map((c) => `${c.componentCode || c.componentDescription || "Component"}: ${c.auditorRemarks.trim()}`);
    return parts.join(" | ");
  }

  function skuRecycledQty(components: JoinedAuditRow[]): number {
    return components.reduce((sum, c) => sum + c.recycledQty, 0);
  }

  function updateComponentRow(sourceComponentId: string, field: keyof FgSkuAuditRow, value: string) {
    setComponentRowsState((current) => {
      const existing = current.find((row) => row.sourceComponentId === sourceComponentId);
      if (existing) {
        return current.map((row) => row.sourceComponentId === sourceComponentId ? { ...row, [field]: value } : row);
      }
      return [...current, { ...emptyAuditRow(crypto.randomUUID(), sourceComponentId), [field]: value }];
    });
  }

  function updateSkuExtra(fgCode: string, field: keyof FgSkuSkuExtra, value: string) {
    setSkuExtras((current) => ({
      ...current,
      [fgCode]: { ...(current[fgCode] ?? emptySkuExtra()), [field]: value },
    }));
  }

  function getSkuExtra(fgCode: string): FgSkuSkuExtra {
    return skuExtras[fgCode] ?? emptySkuExtra();
  }

  async function persist(nextRows: FgSkuAuditRow[], nextSkuExtras: Record<string, FgSkuSkuExtra>, successMessage = "FG / SKU audit remarks saved.") {
    setSaving(true);
    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/fg-sku-audit`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ componentRows: nextRows, skuExtras: nextSkuExtras }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The FG / SKU audit remarks could not be saved.");
      setComponentRowsState(nextRows);
      setSkuExtras(nextSkuExtras);
      setSavedRows(nextRows);
      setSavedSkuExtras(nextSkuExtras);
      messageApi.success(successMessage);
      return true;
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The FG / SKU audit remarks could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function undoRow(sourceComponentId: string) {
    const saved = savedRows.find((row) => row.sourceComponentId === sourceComponentId);
    setComponentRowsState((current) => {
      if (saved) return current.map((row) => row.sourceComponentId === sourceComponentId ? saved : row);
      return current.filter((row) => row.sourceComponentId !== sourceComponentId);
    });
  }

  function undoSku(fgCode: string) {
    setSkuExtras((current) => {
      const saved = savedSkuExtras[fgCode];
      if (saved) return { ...current, [fgCode]: saved };
      const next = { ...current };
      delete next[fgCode];
      return next;
    });
  }

  function triggerUpload(kind: "component" | "sku", rowId?: string, fgCode?: string) {
    pendingUpload.current = { kind, rowId, fgCode };
    fileInputRef.current?.click();
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const pending = pendingUpload.current;
    event.target.value = "";
    pendingUpload.current = null;
    if (!file || !pending) return;
    try {
      const fileKey = pending.kind === "component"
        ? `audit-${pending.rowId}`
        : `audit-sku-${pending.fgCode}`;
      // SKU keys may contain non-uuid chars; use a hash-based key for sku extras.
      const actualKey = pending.kind === "component"
        ? `audit-${pending.rowId}`
        : `audit-${crypto.randomUUID()}`;
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/${actualKey}`, {
        method: "POST",
        body: formData,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The document could not be uploaded.");
      if (pending.kind === "component" && pending.rowId) {
        updateComponentRow(pending.rowId, "additionalDocumentFileId", result.fileId);
        updateComponentRow(pending.rowId, "additionalDocumentFileName", result.fileName);
      } else if (pending.kind === "sku" && pending.fgCode) {
        updateSkuExtra(pending.fgCode, "additionalDocumentFileId", result.fileId);
        updateSkuExtra(pending.fgCode, "additionalDocumentFileName", result.fileName);
        updateSkuExtra(pending.fgCode, "additionalDocumentFileKey", result.fileKey ?? actualKey);
      }
      messageApi.success("Document uploaded.");
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The document could not be uploaded.");
    }
  }

  function exportExcel() {
    const exportRows = joinedRows.map((row) => ({
      "SKU Code": row.fgCode,
      "SKU Description": row.fgDescription,
      "Component Code": row.componentCode,
      "Component Description": row.componentDescription,
      "Supplier Name": row.supplierName,
      "Supplier Status": row.supplierStatus,
      "Polymer Type": row.polymerType,
      "Category of EPR": row.categoryOfEpr,
      "Component Compliance": row.componentCompliance,
      "Auditor Remarks": row.auditorRemarks,
      "Manager Remarks": row.managerRemarks,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows, { header: [...FG_SKU_AUDIT_EXCEL_HEADERS] });
    worksheet["!cols"] = FG_SKU_AUDIT_EXCEL_HEADERS.map((header) => ({ wch: Math.max(16, Math.min(36, header.length + 4)) }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "FG SKU Audit Remarks");
    XLSX.writeFile(workbook, "fg-sku-audit-remarks.xlsx");
  }

  const readonlyText = (value: string) => (
    <span className="block min-h-8 rounded-md bg-[#F5F7F5] px-2 py-1.5 text-xs text-[#475569] dark:bg-[#334155] dark:text-[#CBD5E1]">{value || "—"}</span>
  );

  const componentColumns: TableColumnsType<JoinedAuditRow> = [
    { title: "Component Code", dataIndex: "componentCode", width: 150, render: (_v, row) => readonlyText(row.componentCode) },
    {
      title: "Component Image",
      width: 110,
      render: (_v, row) => row.componentImageFileId ? (
        <a href={`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/component-${row.sourceComponentId}?fileId=${row.componentImageFileId}`} target="_blank" rel="noreferrer">
          <img src={`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/component-${row.sourceComponentId}?fileId=${row.componentImageFileId}`} alt={row.componentImageName} className="h-12 w-12 rounded object-cover" />
        </a>
      ) : <span className="text-xs text-[#98A2B3]">No image</span>,
    },
    { title: "Component Description", dataIndex: "componentDescription", width: 200, render: (_v, row) => readonlyText(row.componentDescription) },
    { title: "Name of Supplier", dataIndex: "supplierName", width: 200, render: (_v, row) => readonlyText(row.supplierName) },
    {
      title: "Supplier Status",
      width: 130,
      render: (_v, row) => <Tag color={row.supplierStatus === "Registered" ? "geekblue" : "gold"} className="m-0 text-xs">{row.supplierStatus}</Tag>,
    },
    { title: "EPR Cert. No", width: 150, render: (_v, row) => readonlyText(row.supplierStatus === "Registered" ? row.eprCertificateNumber : "") },
    { title: "Polymer Type", width: 120, render: (_v, row) => readonlyText(row.polymerType) },
    { title: "Component Polymer", width: 140, render: (_v, row) => readonlyText(row.componentPolymer) },
    { title: "Category of EPR", width: 140, render: (_v, row) => readonlyText(row.categoryOfEpr) },
    { title: "Category II Type", width: 170, render: (_v, row) => readonlyText(row.categoryIiType) },
    { title: "Container Capacity", width: 160, render: (_v, row) => readonlyText(row.containerCapacity) },
    { title: "Layer Type", width: 130, render: (_v, row) => readonlyText(row.monolayerMultilayer) },
    { title: "Thickness", width: 100, render: (_v, row) => readonlyText(row.thicknessMicron) },
    { title: "Monthly Purchase MT", width: 150, render: (_v, row) => readonlyText(formatNumber(row.monthlyPurchaseMT)) },
    { title: "Recycled Qty", width: 120, render: (_v, row) => readonlyText(formatNumber(row.recycledQty)) },
    {
      title: "Component Compliance",
      width: 170,
      render: (_v, row) => (
        <Select
          value={row.componentCompliance}
          onChange={(value) => updateComponentRow(row.sourceComponentId, "componentCompliance", value)}
          options={selectOptions(COMPLIANCE_STATUS_OPTIONS)}
          className="w-full text-xs"
          disabled={readOnly || postAuditMode}
        />
      ),
    },
    {
      title: "Auditor Remarks",
      width: 220,
      render: (_v, row) => (
        <Input.TextArea
          value={row.auditorRemarks}
          onChange={(event) => updateComponentRow(row.sourceComponentId, "auditorRemarks", event.target.value)}
          placeholder="Auditor remarks..."
          autoSize={{ minRows: 1, maxRows: 3 }}
          readOnly={readOnly || postAuditMode}
          className={fieldClassName}
        />
      ),
    },
    {
      title: "Additional Document",
      width: 150,
      render: (_v, row) => (
        <div className="flex flex-col gap-1">
          {!readOnly && !postAuditMode && <Button icon={<UploadOutlined />} size="small" onClick={() => triggerUpload("component", row.sourceComponentId)}>Upload</Button>}
          {row.additionalDocumentFileName && (
            <a
              href={`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/audit-${row.sourceComponentId}?fileId=${row.additionalDocumentFileId}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs text-[#4f46e5] hover:underline"
            >
              <EyeOutlined /> View
            </a>
          )}
          {row.additionalDocumentFileName && <span className="truncate text-[10px] text-[#667085]" title={row.additionalDocumentFileName}>{row.additionalDocumentFileName}</span>}
        </div>
      ),
    },
    {
      title: "Manager Remarks",
      width: 180,
      render: (_v, row) => (
        <Input.TextArea
          value={row.managerRemarks}
          onChange={(event) => updateComponentRow(row.sourceComponentId, "managerRemarks", event.target.value)}
          placeholder="Manager remarks..."
          autoSize={{ minRows: 1, maxRows: 3 }}
          readOnly={readOnly || !postAuditMode}
          className={fieldClassName}
        />
      ),
    },
    {
      title: "Action",
      width: 110,
      fixed: "right",
      render: (_v, row) => readOnly ? null : (
        <div className="flex gap-1.5">
          <Button type="primary" size="small" icon={<SaveOutlined />} loading={saving} onClick={() => void persist(componentRowsState, skuExtras)} aria-label="Save audit row" />
          <Button size="small" icon={<UndoOutlined />} onClick={() => undoRow(row.sourceComponentId)} aria-label="Undo audit row changes" />
        </div>
      ),
    },
  ];

  const skuColumns: TableColumnsType<{ fgCode: string; components: JoinedAuditRow[] }> = [
    {
      title: "SKU Code",
      dataIndex: "fgCode",
      width: 110,
      render: (_v, record) => readonlyText(record.components[0]?.fgCode ?? ""),
    },
    {
      title: "SKU Description",
      width: 180,
      render: (_v, record) => readonlyText(record.components[0]?.fgDescription ?? ""),
    },
    {
      title: "Industry Category",
      width: 140,
      render: (_v, record) => readonlyText(record.components[0]?.industryCategory ?? ""),
    },
    {
      title: "Product Image",
      width: 80,
      render: (_v, record) => {
        const img = record.components[0];
        return img?.productImageFileId ? (
          <a href={`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/product-${img.sourceComponentId}?fileId=${img.productImageFileId}`} target="_blank" rel="noreferrer">
            <img src={`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/product-${img.sourceComponentId}?fileId=${img.productImageFileId}`} alt={img.productImageName} className="h-12 w-12 rounded object-cover" />
          </a>
        ) : <span className="text-xs text-[#98A2B3]">No image</span>;
      },
    },
    {
      title: "Recycled Qty",
      width: 90,
      render: (_v, record) => readonlyText(formatNumber(skuRecycledQty(record.components))),
    },
    {
      title: "Product Compliance Status",
      width: 130,
      render: (_v, record) => {
        const status = skuCompliance(record.components);
        return <Tag color={status === "Compliant" ? "geekblue" : "red"} className="m-0 text-xs font-semibold">{status}</Tag>;
      },
    },
    {
      title: "Auditor Remarks",
      width: 200,
      render: (_v, record) => {
        const remarks = skuRemarks(record.components);
        return (
          <Input.TextArea
            value={remarks}
            readOnly
            placeholder="Component remarks will appear here..."
            autoSize={{ minRows: 1, maxRows: 3 }}
            className="min-w-0 bg-[#F5F7F5] text-xs dark:bg-[#334155]"
          />
        );
      },
    },
    {
      title: "Additional Document",
      width: 120,
      render: (_v, record) => {
        const extra = getSkuExtra(record.fgCode);
        return (
          <div className="flex flex-col gap-1">
            {!readOnly && !postAuditMode && <Button icon={<UploadOutlined />} size="small" onClick={() => triggerUpload("sku", undefined, record.fgCode)}>Upload</Button>}
            {extra.additionalDocumentFileName && extra.additionalDocumentFileKey && (
              <a
                href={`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/${extra.additionalDocumentFileKey}?fileId=${extra.additionalDocumentFileId}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs text-[#4f46e5] hover:underline"
              >
                <EyeOutlined /> View
              </a>
            )}
          </div>
        );
      },
    },
    {
      title: "Manager Remarks",
      width: 150,
      render: (_v, record) => {
        const extra = getSkuExtra(record.fgCode);
        return (
          <Input.TextArea
            value={extra.managerRemarks}
            onChange={(event) => updateSkuExtra(record.fgCode, "managerRemarks", event.target.value)}
            placeholder="Manager remarks..."
            autoSize={{ minRows: 1, maxRows: 3 }}
            readOnly={readOnly || !postAuditMode}
            className={fieldClassName}
          />
        );
      },
    },
  ];

  return (
    <div className="space-y-3">
      {messageContext}
      <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFileChange} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0DDC9] bg-[#FFF9F2] px-4 py-3 dark:border-[#5B4637] dark:bg-[#302820]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[10px] font-bold uppercase tracking-[0.16em] ${postAuditMode ? "text-[#4f46e5] dark:text-[#A5B4FC]" : "text-[#B54708] dark:text-[#F0A276]"}`}>{postAuditMode ? "Manager post-audit review" : "Auditor review"}</span>
            <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#64748B] shadow-sm dark:bg-[#1e293b] dark:text-[#CBD5E1]">{skuGroups.length} SKU{skuGroups.length === 1 ? "" : "s"} · {joinedRows.length} component{joinedRows.length === 1 ? "" : "s"}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#7A6557] dark:text-[#C5B2A5]">{postAuditMode ? "Review all onsite audit findings and enter manager remarks for each SKU or component." : "Mark each component as Compliant or Non-Compliant and add auditor remarks. If any component of an SKU is Non-Compliant, the SKU is automatically marked Non-Compliant."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon={<DownloadOutlined />} onClick={exportExcel}>Export Excel</Button>
          {!readOnly && <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => void persist(componentRowsState, skuExtras)}>Save All</Button>}
          {!readOnly && !postAuditMode && (
            <Button
              type="primary"
              icon={<SendOutlined />}
              loading={saving}
              onClick={async () => {
                const saved = await persist(componentRowsState, skuExtras, "FG / SKU audit submitted.");
                if (!saved) return;
                Modal.confirm({
                  title: "Continue to Post Audit Check?",
                  content: "Your FG / SKU audit details are saved. Would you like to go to the Post Audit Check now?",
                  okText: "Yes, go to Post Audit Check",
                  cancelText: "Stay here",
                  onOk: () => router.push(`/dashboard/plastic-waste/audit/${encodeURIComponent(registrationId)}?stage=post-audit`),
                });
              }}
            >
              Submit
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#334155] dark:bg-[#1e293b]">
        <Table
          rowKey="fgCode"
          columns={skuColumns}
          dataSource={skuGroups}
          loading={saving}
          size="small"
          tableLayout="fixed"
          pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: [10, 20, 50] }}
          expandable={{
            expandedRowRender: (record) => (
              <div className="overflow-x-auto">
                <Table<JoinedAuditRow>
                  rowKey="sourceComponentId"
                  columns={componentColumns}
                  dataSource={record.components}
                  size="small"
                  pagination={false}
                  scroll={{ x: 2500 }}
                  className="fg-sku-audit-components"
                />
              </div>
            ),
            rowExpandable: () => true,
          }}
          locale={{ emptyText: <div className="py-12 text-sm text-[#667085]">No SKUs available. Add products in the Finished Goods / SKU Details tab first.</div> }}
          className="fg-sku-audit-table kavach-table"
        />
      </div>
    </div>
  );
}
