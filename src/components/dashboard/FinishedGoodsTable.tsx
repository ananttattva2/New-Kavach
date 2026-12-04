"use client";

import DeleteAllTableButton from "@/components/dashboard/DeleteAllTableButton";
import {
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  PlusOutlined,
  SaveOutlined,
  UndoOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { Button, Image as AntImage, Input, message, Modal, Popconfirm, Select, Table, Upload, type TableColumnsType } from "antd";
import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  FINISHED_GOODS_EXCEL_HEADERS,
  INDUSTRY_CATEGORY_OPTIONS,
  PACKAGING_TYPE_OPTIONS,
  SKU_UOM_OPTIONS,
  SUPPLIER_CATEGORY_OPTIONS,
  SUPPLIER_TYPE_OPTIONS,
  type CodeGenerationChoice,
  type FinishedGoodRow,
  type ProductComplianceImportFile,
} from "@/config/product-compliance";
import { INDIAN_STATES_AND_TERRITORIES } from "@/config/pibo-registration";

type Props = {
  registrationId: string;
  plantId: string;
  plantName: string;
  companyName: string;
  financialYear: string;
  initialRows: FinishedGoodRow[];
  initialImportFiles: ProductComplianceImportFile[];
  onWorkbookUploaded?: (file: ProductComplianceImportFile) => void;
  onWorkbooksCleared?: () => void;
  onSaved?: (rows: FinishedGoodRow[]) => void;
  readOnly?: boolean;
};

type ExcelRecord = Record<(typeof FINISHED_GOODS_EXCEL_HEADERS)[number], string | number>;
type AttachmentPreview = { title: string; fileName: string; url: string; isPdf: boolean };

const fieldClassName = "min-w-0 text-xs";
const selectOptions = (items: readonly string[]) => items.map((value) => ({ label: value, value }));
const generationOptions = selectOptions(["No", "Yes"] as const);

function normalizedWords(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
}

function fourCharacterCode(value: string) {
  const words = normalizedWords(value);
  const joined = words.join("");
  if (!joined) return "CODE";
  if (words[0]?.length >= 4) return `${words[0].slice(0, 3)}${words[0].slice(-1)}`;
  return joined.slice(0, 4).padEnd(4, "X");
}

function yearCode(value: string) {
  const match = value.match(/(\d{4})\D+(\d{2,4})/);
  if (match) return `${match[1].slice(-2)}-${match[2].slice(-2)}`;
  const compact = value.trim().replace(/\s+/g, "");
  if (compact) return compact.slice(-5);
  const now = new Date();
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${String(start).slice(-2)}-${String(start + 1).slice(-2)}`;
}

function sequence(value: number) {
  return String(value).padStart(4, "0");
}

function normalizeSupplierName(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function emptyRow(id: string, systemCode: string): FinishedGoodRow {
  return {
    id,
    systemCode,
    fgCode: "",
    fgDescription: "",
    skuPackQuantity: "",
    skuUom: "",
    productImageFileId: "",
    productImageName: "",
    generateComponentCode: "No",
    componentCode: "",
    componentDescription: "",
    componentImageFileId: "",
    componentImageName: "",
    packagingType: "",
    industryCategory: "",
    generateSupplierCode: "No",
    supplierCode: "",
    supplierName: "",
    supplierState: "",
    supplierType: "",
    supplierCategory: "",
  };
}

function hydrateRow(row: FinishedGoodRow): FinishedGoodRow {
  return {
    ...row,
    productImageFileId: row.productImageFileId ?? "",
    productImageName: row.productImageName ?? "",
    componentImageFileId: row.componentImageFileId ?? "",
    componentImageName: row.componentImageName ?? "",
  };
}

export default function FinishedGoodsTable({ registrationId, plantId, plantName, companyName, financialYear, initialRows, initialImportFiles, onWorkbookUploaded, onWorkbooksCleared, onSaved, readOnly = false }: Props) {
  const [rows, setRows] = useState<FinishedGoodRow[]>(() => initialRows.map(hydrateRow));
  const [savedRows, setSavedRows] = useState<FinishedGoodRow[]>(() => initialRows.map(hydrateRow));
  const [importFiles, setImportFiles] = useState<ProductComplianceImportFile[]>(initialImportFiles);
  const [saving, setSaving] = useState(false);
  const [attachmentPreview, setAttachmentPreview] = useState<AttachmentPreview | null>(null);
  const [messageApi, messageContext] = message.useMessage();
  const importInput = useRef<HTMLInputElement>(null);
  const company = useMemo(() => fourCharacterCode(companyName), [companyName]);
  const plant = useMemo(() => fourCharacterCode(plantName), [plantName]);
  const year = useMemo(() => yearCode(financialYear), [financialYear]);

  const systemCodeFor = (index: number) => `${company}/${year}/Comp/${sequence(index + 1)}`;
  const componentCodeFor = (index: number) => `${company}/${plant}/Comp/${sequence(index + 1)}`;
  const supplierCodeFor = (index: number) => `${company}/${plant}/Sup/${sequence(index + 1)}`;

  function nextAvailableCode(source: FinishedGoodRow[], field: "systemCode" | "componentCode", factory: (index: number) => string) {
    const used = new Set(source.map((row) => row[field].toLowerCase()).filter(Boolean));
    let index = 0;
    while (used.has(factory(index).toLowerCase())) index += 1;
    return factory(index);
  }

  function allocateAvailableCode(used: Set<string>, factory: (index: number) => string) {
    let index = 0;
    while (used.has(factory(index).toLowerCase())) index += 1;
    return factory(index);
  }

  function reconcileSupplierCodes(source: FinishedGoodRow[]) {
    const supplierCodeByName = new Map<string, string>();
    let nextSupplierNumber = 1;
    const usedCodes = new Set(source.map((row) => row.supplierCode).filter(Boolean));

    return source.map((row) => {
      if (row.generateSupplierCode === "Yes" || !row.supplierName.trim()) return row;
      const key = normalizeSupplierName(row.supplierName);
      const reused = supplierCodeByName.get(key);
      if (reused) return { ...row, supplierCode: reused };

      let code = row.supplierCode;
      if (!code || usedCodes.has(code) && source.some((candidate) => candidate.id !== row.id && candidate.supplierCode === code && normalizeSupplierName(candidate.supplierName) !== key)) {
        do {
          code = supplierCodeFor(nextSupplierNumber++);
        } while (usedCodes.has(code));
      }
      usedCodes.add(code);
      supplierCodeByName.set(key, code);
      return { ...row, supplierCode: code };
    });
  }

  function normalizeGeneratedCodes(source: FinishedGoodRow[]) {
    const usedSystemCodes = new Set<string>();
    const usedComponentCodes = new Set<string>();
    const next = source.map((row) => {
      let systemCode = row.systemCode;
      if (!systemCode || usedSystemCodes.has(systemCode.toLowerCase())) {
        systemCode = allocateAvailableCode(usedSystemCodes, systemCodeFor);
      }
      usedSystemCodes.add(systemCode.toLowerCase());

      let componentCode = row.componentCode;
      if (row.generateComponentCode === "No" && (!componentCode || usedComponentCodes.has(componentCode.toLowerCase()))) {
        componentCode = allocateAvailableCode(usedComponentCodes, componentCodeFor);
      }
      if (componentCode) usedComponentCodes.add(componentCode.toLowerCase());
      return { ...row, systemCode, componentCode };
    });
    return reconcileSupplierCodes(next);
  }

  function updateRow(id: string, field: keyof FinishedGoodRow, value: string) {
    setRows((current) => {
      let next = current.map((row) => row.id === id ? { ...row, [field]: value } : row);
      if (field === "generateComponentCode") {
        next = next.map((row, index) => row.id === id
          ? { ...row, componentCode: value === "No" ? componentCodeFor(index) : "" }
          : row);
      }
      if (field === "generateSupplierCode" && value === "Yes") {
        next = next.map((row) => row.id === id ? { ...row, supplierCode: "" } : row);
      }
      if (field === "supplierName" || field === "generateSupplierCode") next = reconcileSupplierCodes(next);
      return next;
    });
  }

  function addRow() {
    const id = crypto.randomUUID();
    setRows((current) => {
      const systemCode = nextAvailableCode(current, "systemCode", systemCodeFor);
      const componentCode = nextAvailableCode(current, "componentCode", componentCodeFor);
      return reconcileSupplierCodes([...current, { ...emptyRow(id, systemCode), componentCode }]);
    });
  }

  async function persist(nextRows: FinishedGoodRow[], successMessage = "Finished goods details saved.", clearUploads = false) {
    setSaving(true);
    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: nextRows, clearUploads }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The table could not be saved.");
      setRows(nextRows);
      setSavedRows(nextRows);
      onSaved?.(nextRows);
      if (clearUploads) {
        setImportFiles([]);
        onWorkbooksCleared?.();
      }
      messageApi.success(successMessage);
      return true;
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The table could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function removeRow(id: string) {
    const next = normalizeGeneratedCodes(rows.filter((row) => row.id !== id));
    void persist(next, "Product row deleted.");
  }

  function undoRow(id: string) {
    const saved = savedRows.find((row) => row.id === id);
    setRows((current) => saved
      ? current.map((row) => row.id === id ? saved : row)
      : current.filter((row) => row.id !== id));
  }

  async function uploadFile(file: File, fileKey: string) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/${fileKey}`, {
      method: "POST",
      body: formData,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The file could not be uploaded.");
    return result as { fileId: string; fileName: string; contentType: string; size: number; fileKey: string };
  }

  function fileHref(fileKey: string, fileId: string) {
    return `/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/${fileKey}?fileId=${encodeURIComponent(fileId)}`;
  }

  function attachmentUpload(id: string, kind: "product" | "component", file: File) {
    const valid = file.type.startsWith("image/") || file.type === "application/pdf";
    if (!valid) {
      messageApi.error("Choose a JPG, PNG, WebP, or PDF file.");
      return Upload.LIST_IGNORE;
    }
    void (async () => {
      setSaving(true);
      try {
        const result = await uploadFile(file, `${kind}-${id}`);
        const idField = kind === "product" ? "productImageFileId" : "componentImageFileId";
        const nameField = kind === "product" ? "productImageName" : "componentImageName";
        const next = rows.map((row) => row.id === id
          ? { ...row, [idField]: result.fileId, [nameField]: result.fileName }
          : row);
        await persist(next, `${kind === "product" ? "Product" : "Component"} attachment uploaded and saved.`);
      } catch (error) {
        messageApi.error(error instanceof Error ? error.message : "The attachment could not be uploaded.");
      } finally {
        setSaving(false);
      }
    })();
    return false;
  }

  function exportExcel() {
    const exportRows: ExcelRecord[] = rows.map((row) => ({
      "System Code": row.systemCode,
      "FG Code": row.fgCode,
      "FG Description": row.fgDescription,
      "SKU Pack Quantity": row.skuPackQuantity,
      "SKU UOM": row.skuUom,
      "Product Image": row.productImageName,
      "Generate Component Code": row.generateComponentCode,
      "Component Code": row.componentCode,
      "Component Description": row.componentDescription,
      "Component Image": row.componentImageName,
      "Packaging Type": row.packagingType,
      "Industry Category": row.industryCategory,
      "Generate Supplier Code": row.generateSupplierCode,
      "Supplier Code": row.supplierCode,
      "Supplier Name": row.supplierName,
      "Supplier State": row.supplierState,
      "Supplier Type": row.supplierType,
      "Supplier Category": row.supplierCategory,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows, { header: [...FINISHED_GOODS_EXCEL_HEADERS] });
    worksheet["!cols"] = FINISHED_GOODS_EXCEL_HEADERS.map((header) => ({ wch: Math.max(16, Math.min(32, header.length + 4)) }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Finished Goods");
    XLSX.writeFile(workbook, `${companyName.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "KAVACH"}-finished-goods.xlsx`);
  }

  async function importExcel(file: File) {
    try {
      const workbook = XLSX.read(await file.arrayBuffer());
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!worksheet) throw new Error("The workbook does not contain a worksheet.");
      const imported = XLSX.utils.sheet_to_json<ExcelRecord>(worksheet, { defval: "" });
      if (!imported.length) throw new Error("No product rows were found in the first worksheet.");
      if (rows.length + imported.length > 500) throw new Error("A maximum of 500 finished-good rows is allowed per plant.");

      const importId = crypto.randomUUID();
      const uploadedWorkbook = await uploadFile(file, `excel-${importId}`);
      const importFile: ProductComplianceImportFile = {
        id: importId,
        fileId: uploadedWorkbook.fileId,
        fileName: uploadedWorkbook.fileName,
        contentType: uploadedWorkbook.contentType,
        size: uploadedWorkbook.size,
        uploadedAt: new Date().toISOString(),
      };
      setImportFiles((current) => [...current, importFile]);
      onWorkbookUploaded?.(importFile);

      const text = (value: unknown) => String(value ?? "").trim();
      const choice = (value: unknown): CodeGenerationChoice => text(value).toLowerCase() === "yes" ? "Yes" : "No";
      const appended = imported.map((record) => {
        const row = emptyRow(crypto.randomUUID(), "");
        return {
          ...row,
          fgCode: text(record["FG Code"]),
          fgDescription: text(record["FG Description"]),
          skuPackQuantity: text(record["SKU Pack Quantity"]),
          skuUom: text(record["SKU UOM"]),
          productImageName: text(record["Product Image"]),
          generateComponentCode: choice(record["Generate Component Code"]),
          componentCode: text(record["Component Code"]),
          componentDescription: text(record["Component Description"]),
          componentImageName: text(record["Component Image"]),
          packagingType: text(record["Packaging Type"]),
          industryCategory: text(record["Industry Category"]),
          generateSupplierCode: choice(record["Generate Supplier Code"]),
          supplierCode: text(record["Supplier Code"]),
          supplierName: text(record["Supplier Name"]),
          supplierState: text(record["Supplier State"]),
          supplierType: text(record["Supplier Type"]),
          supplierCategory: text(record["Supplier Category"]),
        } satisfies FinishedGoodRow;
      });
      const next = normalizeGeneratedCodes([...rows, ...appended]);
      await persist(next, `${imported.length} product row${imported.length === 1 ? "" : "s"} imported and saved.`);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The Excel workbook could not be imported.");
    } finally {
      if (importInput.current) importInput.current.value = "";
    }
  }

  const textInput = (row: FinishedGoodRow, field: keyof FinishedGoodRow, placeholder: string, fieldReadOnly = false) => {
    const isLocked = fieldReadOnly || readOnly;
    return (
      <Input
        value={String(row[field])}
        onChange={(event) => updateRow(row.id, field, event.target.value)}
        placeholder={placeholder}
        readOnly={isLocked}
        className={`${fieldClassName} ${isLocked ? "bg-[#F5F7F5] text-[#475569]" : ""}`}
      />
    );
  };

  const select = (row: FinishedGoodRow, field: keyof FinishedGoodRow, options: { label: string; value: string }[], placeholder: string) => (
    <Select
      value={String(row[field]) || undefined}
      onChange={(value) => updateRow(row.id, field, value)}
      options={options}
      placeholder={placeholder}
      className="w-full text-xs"
      showSearch
      optionFilterProp="label"
      disabled={readOnly}
    />
  );

  const attachmentCell = (row: FinishedGoodRow, kind: "product" | "component") => {
    const fileName = kind === "product" ? row.productImageName : row.componentImageName;
    const fileId = kind === "product" ? row.productImageFileId : row.componentImageFileId;
    const url = fileId ? fileHref(`${kind}-${row.id}`, fileId) : "";
    const isPdf = fileName.toLowerCase().endsWith(".pdf");
    const title = kind === "product" ? "Product Image" : "Component Image";
    return (
      <div className="flex min-h-10 items-center gap-2">
        {fileId && !isPdf && (
          <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-md border border-[#E2E8F0] bg-[#EEF2FF]">
            <AntImage src={url} alt={fileName} width={34} height={34} preview={false} className="object-contain" />
          </span>
        )}
        {fileId && isPdf && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-[#F2D2D2] bg-[#FFF3F3] text-[#C13B3B]">
            <FilePdfOutlined />
          </span>
        )}
        {fileId ? (
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setAttachmentPreview({ title, fileName, url, isPdf })}
              className="kj-focus-ring flex items-center gap-1 text-[11px] font-semibold text-[#D45516] hover:underline"
            >
              <EyeOutlined /> View
            </button>
            {!readOnly && (
              <Upload accept="image/jpeg,image/png,image/webp,application/pdf,.pdf" showUploadList={false} beforeUpload={(file) => attachmentUpload(row.id, kind, file)}>
                <button type="button" className="kj-focus-ring mt-0.5 text-[10px] text-[#667085] hover:text-[#4f46e5]">Change</button>
              </Upload>
            )}
          </div>
        ) : (
          !readOnly ? (
            <>
              <Upload accept="image/jpeg,image/png,image/webp,application/pdf,.pdf" showUploadList={false} beforeUpload={(file) => attachmentUpload(row.id, kind, file)}>
                <Button size="small" icon={<UploadOutlined />} aria-label={`Upload ${kind} image or PDF`} />
              </Upload>
              <span className="max-w-24 truncate text-[11px] text-[#64748B]">No image</span>
            </>
          ) : (
            <span className="max-w-24 truncate text-[11px] text-[#64748B]">No image</span>
          )
        )}
      </div>
    );
  };

  const columns: TableColumnsType<FinishedGoodRow> = [
    { title: "#", width: 50, fixed: "left", render: (_value, _row, index) => <span className="font-semibold">{index + 1}</span> },
    { title: "System Code", dataIndex: "systemCode", width: 190, fixed: "left", render: (_value, row) => textInput(row, "systemCode", "Auto generated", true) },
    { title: "FG Code", dataIndex: "fgCode", width: 160, fixed: "left", render: (_value, row) => textInput(row, "fgCode", "FG code") },
    { title: "FG Description", width: 220, render: (_value, row) => textInput(row, "fgDescription", "Finished good description") },
    { title: "SKU Pack Quantity", width: 160, render: (_value, row) => textInput(row, "skuPackQuantity", "Quantity") },
    { title: "SKU UOM", width: 130, render: (_value, row) => select(row, "skuUom", selectOptions(SKU_UOM_OPTIONS), "UOM") },
    { title: "Product Image", width: 200, render: (_value, row) => attachmentCell(row, "product") },
    { title: "Generate Component Code", width: 210, render: (_value, row) => select(row, "generateComponentCode", generationOptions, "Select") },
    { title: "Component Code", width: 190, render: (_value, row) => textInput(row, "componentCode", row.generateComponentCode === "No" ? "Auto generated" : "Enter code", row.generateComponentCode === "No") },
    { title: "Component Description", width: 230, render: (_value, row) => textInput(row, "componentDescription", "Component description") },
    { title: "Component Image", width: 200, render: (_value, row) => attachmentCell(row, "component") },
    { title: "Packaging Type", width: 170, render: (_value, row) => select(row, "packagingType", selectOptions(PACKAGING_TYPE_OPTIONS), "Select") },
    { title: "Industry Category", width: 190, render: (_value, row) => select(row, "industryCategory", selectOptions(INDUSTRY_CATEGORY_OPTIONS), "Select") },
    { title: "Generate Supplier Code", width: 200, render: (_value, row) => select(row, "generateSupplierCode", generationOptions, "Select") },
    { title: "Supplier Code", width: 190, render: (_value, row) => textInput(row, "supplierCode", row.generateSupplierCode === "No" ? "Auto generated" : "Enter code", row.generateSupplierCode === "No") },
    { title: "Supplier Name", width: 210, render: (_value, row) => textInput(row, "supplierName", "Supplier name") },
    { title: "Supplier State", width: 190, render: (_value, row) => select(row, "supplierState", selectOptions(INDIAN_STATES_AND_TERRITORIES), "Select state") },
    { title: "Supplier Type", width: 190, render: (_value, row) => select(row, "supplierType", selectOptions(SUPPLIER_TYPE_OPTIONS), "Select type") },
    { title: "Supplier Category", width: 190, render: (_value, row) => select(row, "supplierCategory", selectOptions(SUPPLIER_CATEGORY_OPTIONS), "Select category") },
    {
      title: "Actions", width: 142, fixed: "right",
      render: (_value, row) => readOnly ? null : (
        <div className="flex gap-1.5">
          <Button type="primary" size="small" icon={<SaveOutlined />} onClick={() => void persist(normalizeGeneratedCodes(rows))} aria-label="Save table" />
          <Button size="small" icon={<UndoOutlined />} onClick={() => undoRow(row.id)} aria-label="Undo row changes" />
          <Popconfirm title="Delete this product row?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => removeRow(row.id)}>
            <Button danger size="small" icon={<DeleteOutlined />} aria-label="Delete row" />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      {messageContext}
      <Modal
        open={Boolean(attachmentPreview)}
        title={attachmentPreview?.title}
        width={840}
        centered
        destroyOnHidden
        onCancel={() => setAttachmentPreview(null)}
        footer={attachmentPreview ? [
          <Button key="download" icon={<DownloadOutlined />} href={attachmentPreview.url} download={attachmentPreview.fileName}>Download</Button>,
          <Button key="close" onClick={() => setAttachmentPreview(null)}>Close</Button>,
        ] : null}
      >
        {attachmentPreview && (
          <div className="mt-5 flex min-h-[420px] items-center justify-center rounded-xl bg-[#F4F6F5] p-4 sm:p-7 dark:bg-[#0F172A]">
            {attachmentPreview.isPdf ? (
              <iframe
                src={attachmentPreview.url}
                title={attachmentPreview.fileName}
                className="h-[560px] w-full rounded-lg border border-[#E2E8F0] bg-white dark:border-[#334155]"
              />
            ) : (
              <AntImage
                src={attachmentPreview.url}
                alt={attachmentPreview.fileName}
                preview={false}
                className="max-h-[560px] max-w-full object-contain shadow-md"
              />
            )}
          </div>
        )}
      </Modal>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0DDC9] bg-[#FFF9F2] px-4 py-3 dark:border-[#5B4637] dark:bg-[#302820]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B54708] dark:text-[#F0A276]">Wide table focus</span>
            <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#64748B] shadow-sm dark:bg-[#1e293b] dark:text-[#CBD5E1]">{rows.length} product row{rows.length === 1 ? "" : "s"}</span>
            <span className="text-[11px] text-[#667085] dark:text-[#94A3B8]">Pinned: System Code and FG Code</span>
          </div>
          <p className="mt-1 text-[11px] text-[#7A6557] dark:text-[#C5B2A5]">Select <b>No</b> to auto-generate a component or supplier code; select <b>Yes</b> to enter your own. Identical supplier names reuse one supplier code.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={importInput} type="file" accept=".xlsx,.xls" className="hidden" onChange={(event) => event.target.files?.[0] && void importExcel(event.target.files[0])} />
          {!readOnly && <Button icon={<UploadOutlined />} onClick={() => importInput.current?.click()}>Upload Excel</Button>}
          <Button icon={<DownloadOutlined />} onClick={exportExcel}>Export Excel</Button>
          {!readOnly && <Button icon={<PlusOutlined />} onClick={addRow}>Add Product</Button>}
          {!readOnly && <DeleteAllTableButton table="finished-good rows" description="All product rows and saved Excel uploads in this table will be removed."
            disabled={saving || (!rows.length && !importFiles.length)} onDelete={() => persist([], "Finished goods cleared.", true)} />}
          {!readOnly && <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => void persist(normalizeGeneratedCodes(rows))}>Save All</Button>}
        </div>
      </div>

      {importFiles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAF8] px-3 py-2 dark:border-[#334155] dark:bg-[#1E293B]">
          <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#CBD5E1]">Saved Excel uploads:</span>
          {importFiles.slice(-3).reverse().map((file) => (
            <a
              key={file.id}
              href={fileHref(`excel-${file.id}`, file.fileId)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-64 items-center gap-1.5 rounded-full border border-[#C7D2FE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#4f46e5] hover:border-[#A5B4FC] dark:border-[#475569] dark:bg-[#1e293b] dark:text-[#A5B4FC]"
              title={file.fileName}
            >
              <FileExcelOutlined /> <span className="truncate">{file.fileName}</span>
            </a>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-[#E2E8F0] bg-white dark:border-[#334155] dark:bg-[#1e293b]">
        <Table<FinishedGoodRow>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={saving}
          size="small"
          sticky={{ offsetHeader: 72 }}
          scroll={{ x: 3650 }}
          pagination={{ pageSize: 5, showSizeChanger: true, pageSizeOptions: [5, 10, 20, 50], showTotal: (total) => `${total} products` }}
          locale={{ emptyText: <div className="py-12 text-sm text-[#667085]">No product rows yet. Select Add Product or upload an Excel workbook.</div> }}
          className="finished-goods-table kavach-table"
        />
      </div>
      <p className="text-[11px] text-[#667085] dark:text-[#94A3B8]">Images and PDFs are stored securely with their product rows. Imported Excel workbooks and their parsed table data are both retained.</p>
    </div>
  );
}
