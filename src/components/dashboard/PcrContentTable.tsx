"use client";

import DeleteAllTableButton from "@/components/dashboard/DeleteAllTableButton";
import { calcMonthlyPurchaseMT, calcRecycledQty, calcRecycledQrtAmount, calcVirginQty, calcVirginQtyAmount } from "@/lib/pcr-quantities";
import { DeleteOutlined, DownloadOutlined, SaveOutlined, UndoOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Input, message, Popconfirm, Select, Table, type TableColumnsType } from "antd";
import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  PCR_CONTENT_EXCEL_HEADERS,
  PCR_PPW_UOM_OPTIONS,
  PCR_UOM_OPTIONS,
  type ComponentDetailRow,
  type FinishedGoodRow,
  type PcrContentRow,
} from "@/config/product-compliance";

type Props = {
  registrationId: string;
  plantId: string;
  companyName: string;
  finishedGoodRows: FinishedGoodRow[];
  componentRows: ComponentDetailRow[];
  initialRows: PcrContentRow[];
  onSaved?: (rows: PcrContentRow[]) => void;
  readOnly?: boolean;
};

type JoinedRow = FinishedGoodRow & ComponentDetailRow & PcrContentRow;
type ExcelRecord = Record<(typeof PCR_CONTENT_EXCEL_HEADERS)[number], string | number>;

const fieldClassName = "min-w-0 text-xs";
const selectOptions = (items: readonly string[]) => items.map((value) => ({ label: value, value }));

function emptyPcrRow(id: string): PcrContentRow {
  return {
    id,
    dateOfInvoice: "",
    purchaseQty: "",
    uom: "",
    perPieceWeight: "",
    ppwUom: "",
    recycledPercent: "",
    recycledRate: "",
    virginRate: "",
    virginQty: "",
    virginQtyAmount: "",
  };
}

// Ensure every field is a string so legacy rows loaded from the DB
// (which may pre-date newer columns) do not break Zod validation on save.
function hydrateRow(row: PcrContentRow): PcrContentRow {
  return {
    ...emptyPcrRow(row.id),
    ...row,
    dateOfInvoice: row.dateOfInvoice ?? "",
    purchaseQty: row.purchaseQty ?? "",
    uom: row.uom ?? "",
    perPieceWeight: row.perPieceWeight ?? "",
    ppwUom: row.ppwUom ?? "",
    recycledPercent: row.recycledPercent ?? "",
    recycledRate: row.recycledRate ?? "",
    virginRate: row.virginRate ?? "",
    virginQty: row.virginQty ?? "",
    virginQtyAmount: row.virginQtyAmount ?? "",
  };
}

const formatNumber = (value: number) => {
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round(value * 1000) / 1000;
  return String(rounded);
};

export default function PcrContentTable({ registrationId, plantId, companyName, finishedGoodRows, componentRows, initialRows, onSaved, readOnly = false }: Props) {
  const [rows, setRows] = useState<PcrContentRow[]>(() => initialRows.map(hydrateRow));
  const [savedRows, setSavedRows] = useState<PcrContentRow[]>(() => initialRows.map(hydrateRow));
  const [saving, setSaving] = useState(false);
  const [messageApi, messageContext] = message.useMessage();
  const importInput = useRef<HTMLInputElement>(null);

  const componentById = useMemo(
    () => new Map(componentRows.map((row) => [row.id, row])),
    [componentRows],
  );

  const joinedRows = useMemo<JoinedRow[]>(() => {
    const byId = new Map(rows.map((row) => [row.id, row]));
    return finishedGoodRows.map((fg) => ({
      ...fg,
      ...(componentById.get(fg.id) ?? {}),
      ...(byId.get(fg.id) ?? emptyPcrRow(fg.id)),
    })) as JoinedRow[];
  }, [finishedGoodRows, componentById, rows]);

  function updateRow(id: string, field: keyof PcrContentRow, value: string) {
    setRows((current) => {
      const existing = current.find((row) => row.id === id);
      if (existing) {
        return current.map((row) => row.id === id ? { ...row, [field]: value } : row);
      }
      return [...current, { ...emptyPcrRow(id), [field]: value }];
    });
  }

  // Pure helper: converts a whole-number percentage to a fraction.
  // e.g. 25 → 0.25, 100 → 1, 0.25 → 0.25 (unchanged), "" → "".
  function normalizePercentValue(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) return "";
    const parsed = parseFloat(trimmed);
    if (!Number.isFinite(parsed)) return trimmed;
    const normalized = parsed > 1 ? parsed / 100 : parsed;
    return String(Math.round(normalized * 100000) / 100000);
  }

  // When the user finishes typing a percentage, values greater than 1 are
  // treated as a whole-number percentage and converted to a fraction.
  function normalizePercent(id: string, value: string) {
    updateRow(id, "recycledPercent", normalizePercentValue(value));
  }

  async function persist(nextRows: PcrContentRow[], successMessage = "PCR content details saved.") {
    setSaving(true);
    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/pcr-content`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: nextRows }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The table could not be saved.");
      setRows(nextRows);
      setSavedRows(nextRows);
      onSaved?.(nextRows);
      messageApi.success(successMessage);
      return true;
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The table could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function undoRow(id: string) {
    setRows((current) => {
      const saved = savedRows.find((row) => row.id === id);
      if (saved) {
        return current.map((row) => row.id === id ? saved : row);
      }
      return current.filter((row) => row.id !== id);
    });
  }

  function removeRow(id: string) {
    const next = rows.filter((row) => row.id !== id);
    void persist(next, "PCR content row deleted.");
  }

  function exportExcel() {
    const exportRows: ExcelRecord[] = joinedRows.map((row) => ({
      "System Code": row.systemCode,
      "SKU Code": row.fgCode,
      "Supplier Name": row.supplierName,
      "Component Code": row.componentCode,
      "Component Description": row.componentDescription,
      "Polymer Type": row.polymerType,
      "Component Polymer": row.componentPolymer,
      "Category of EPR": row.categoryOfEpr,
      "Date of invoice": row.dateOfInvoice,
      "Purchase Qty": row.purchaseQty,
      "UOM": row.uom,
      "Per Piece Weight": row.perPieceWeight,
      "PPW UOM": row.ppwUom,
      "Monthly purchase MT": formatNumber(calcMonthlyPurchaseMT(row)),
      "Recycled %": row.recycledPercent,
      "Recycled QTY": formatNumber(calcRecycledQty(row)),
      "Recycled Rate": row.recycledRate,
      "Recycled Qrt Amount": formatNumber(calcRecycledQrtAmount(row)),
      "Virgin Rate": row.virginRate,
      "Virgin Qty": formatNumber(calcVirginQty(row)),
      "Virgin Qty Amount": formatNumber(calcVirginQtyAmount(row)),
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows, { header: [...PCR_CONTENT_EXCEL_HEADERS] });
    worksheet["!cols"] = PCR_CONTENT_EXCEL_HEADERS.map((header) => ({ wch: Math.max(16, Math.min(32, header.length + 4)) }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "PCR Content Used");
    const safeName = companyName.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "KAVACH";
    XLSX.writeFile(workbook, `${safeName}-pcr-content-used.xlsx`);
  }

  async function importExcel(file: File) {
    setSaving(true);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const worksheet = workbook.Sheets["PCR Content Used"] ?? workbook.Sheets[workbook.SheetNames[0]];
      if (!worksheet) throw new Error("The workbook does not contain a worksheet.");
      const imported = XLSX.utils.sheet_to_json<ExcelRecord>(worksheet, { defval: "" });
      if (!imported.length) throw new Error("No PCR content rows were found in the worksheet.");

      const text = (value: unknown) => value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? "").trim();
      const codeKey = (value: unknown) => text(value).replace(/\s+/g, "").toUpperCase();
      const goodsByCode = new Map<string, string[]>();
      for (const good of finishedGoodRows) {
        const code = codeKey(good.systemCode);
        if (code) goodsByCode.set(code, [...(goodsByCode.get(code) ?? []), good.id]);
      }
      const nextById = new Map(rows.map((row) => [row.id, row]));
      const importedIds = new Set<string>();
      for (const [index, record] of imported.entries()) {
        const systemCode = text(record["System Code"]);
        if (!systemCode) throw new Error(`Excel data row ${index + 1} is missing its System Code. Use the PCR Content export for this plant.`);
        const matches = goodsByCode.get(codeKey(systemCode));
        if (!matches) throw new Error(`System Code "${systemCode}" does not match a finished good in this plant.`);
        if (matches.length !== 1) throw new Error(`System Code "${systemCode}" matches multiple finished goods in this plant.`);
        const [id] = matches;
        if (importedIds.has(id)) throw new Error(`System Code "${systemCode}" appears more than once in the workbook.`);
        importedIds.add(id);
        const recycledPercent = text(record["Recycled %"]);
        nextById.set(id, {
          ...emptyPcrRow(id),
          dateOfInvoice: text(record["Date of invoice"]),
          purchaseQty: text(record["Purchase Qty"]),
          uom: text(record["UOM"]),
          perPieceWeight: text(record["Per Piece Weight"]),
          ppwUom: text(record["PPW UOM"]),
          recycledPercent: recycledPercent.endsWith("%")
            ? String(Number.parseFloat(recycledPercent) / 100)
            : normalizePercentValue(recycledPercent),
          recycledRate: text(record["Recycled Rate"]),
          virginRate: text(record["Virgin Rate"]),
        });
      }
      const next = [...nextById.values()].map(hydrateRow);
      if (next.length > 500) throw new Error("A maximum of 500 PCR content rows is allowed per plant.");
      await persist(next, `${imported.length} PCR content row${imported.length === 1 ? "" : "s"} imported and saved.`);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The Excel workbook could not be imported.");
    } finally {
      setSaving(false);
      if (importInput.current) importInput.current.value = "";
    }
  }

  const textInput = (row: JoinedRow, field: keyof PcrContentRow, placeholder: string) => (
    <Input
      value={String(row[field] ?? "")}
      onChange={(event) => updateRow(row.id, field, event.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      className={fieldClassName}
    />
  );

  const selectInput = (
    row: JoinedRow,
    field: keyof PcrContentRow,
    options: { label: string; value: string }[],
    placeholder: string,
  ) => (
    <Select
      value={String(row[field] ?? "") || undefined}
      onChange={(value) => updateRow(row.id, field, value)}
      options={options}
      placeholder={placeholder}
      className="w-full text-xs"
      showSearch
      optionFilterProp="label"
      disabled={readOnly}
    />
  );

  const readonlyText = (value: string) => (
    <span className="block rounded-md bg-[#F5F7F5] px-2 py-1.5 text-xs text-[#475569] dark:bg-[#334155] dark:text-[#CBD5E1]">{value || "—"}</span>
  );

  const calcText = (value: number) => (
    <span className="block rounded-md bg-[#EEF2FF] px-2 py-1.5 text-xs font-medium text-[#4F46E5] dark:bg-[#1E293B] dark:text-[#A5B4FC]">{formatNumber(value)}</span>
  );

  const columns: TableColumnsType<JoinedRow> = [
    { title: "#", width: 50, fixed: "left", render: (_value, _row, index) => <span className="font-semibold">{index + 1}</span> },
    { title: "System Code", dataIndex: "systemCode", width: 170, fixed: "left", render: (_value, row) => readonlyText(row.systemCode) },
    { title: "SKU Code", dataIndex: "fgCode", width: 140, fixed: "left", render: (_value, row) => readonlyText(row.fgCode) },
    { title: "Supplier Name", dataIndex: "supplierName", width: 200, render: (_value, row) => readonlyText(row.supplierName) },
    { title: "Component Code", dataIndex: "componentCode", width: 170, render: (_value, row) => readonlyText(row.componentCode) },
    { title: "Component Description", dataIndex: "componentDescription", width: 230, render: (_value, row) => readonlyText(row.componentDescription) },
    { title: "Polymer Type", dataIndex: "polymerType", width: 130, render: (_value, row) => readonlyText(row.polymerType) },
    { title: "Component Polymer", dataIndex: "componentPolymer", width: 160, render: (_value, row) => readonlyText(row.componentPolymer) },
    { title: "Category of EPR", dataIndex: "categoryOfEpr", width: 150, render: (_value, row) => readonlyText(row.categoryOfEpr) },
    { title: "Date of invoice", width: 150, render: (_value, row) => textInput(row, "dateOfInvoice", "DD-MM-YYYY") },
    { title: "Purchase Qty", width: 130, render: (_value, row) => textInput(row, "purchaseQty", "Qty") },
    { title: "UOM", width: 150, render: (_value, row) => selectInput(row, "uom", selectOptions(PCR_UOM_OPTIONS), "Select") },
    { title: "Per Piece Weight", width: 150, render: (_value, row) => textInput(row, "perPieceWeight", "Weight") },
    { title: "PPW UOM", width: 120, render: (_value, row) => selectInput(row, "ppwUom", selectOptions(PCR_PPW_UOM_OPTIONS), "Select") },
    { title: "Monthly purchase MT", width: 170, render: (_value, row) => calcText(calcMonthlyPurchaseMT(row)) },
    {
      title: "Recycled %",
      width: 120,
      render: (_value, row) => (
        <Input
          value={String(row.recycledPercent ?? "")}
          onChange={(event) => updateRow(row.id, "recycledPercent", event.target.value)}
          onBlur={(event) => normalizePercent(row.id, event.target.value)}
          placeholder="e.g. 25"
          readOnly={readOnly}
          className={fieldClassName}
        />
      ),
    },
    { title: "Recycled QTY", width: 140, render: (_value, row) => calcText(calcRecycledQty(row)) },
    { title: "Recycled Rate", width: 140, render: (_value, row) => textInput(row, "recycledRate", "Rate") },
    { title: "Recycled Qrt Amount", width: 180, render: (_value, row) => calcText(calcRecycledQrtAmount(row)) },
    { title: "Virgin Rate", width: 130, render: (_value, row) => textInput(row, "virginRate", "Rate") },
    { title: "Virgin Qty", width: 130, render: (_value, row) => calcText(calcVirginQty(row)) },
    { title: "Virgin Qty Amount", width: 170, render: (_value, row) => calcText(calcVirginQtyAmount(row)) },
    {
      title: "Actions", width: 142, fixed: "right",
      render: (_value, row) => readOnly ? null : (
        <div className="flex gap-1.5">
          <Button type="primary" size="small" icon={<SaveOutlined />} onClick={() => void persist(rows)} aria-label="Save table" />
          <Button size="small" icon={<UndoOutlined />} onClick={() => undoRow(row.id)} aria-label="Undo row changes" />
          <Popconfirm title="Delete this PCR content row?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => removeRow(row.id)}>
            <Button danger size="small" icon={<DeleteOutlined />} aria-label="Delete row" />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      {messageContext}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0DDC9] bg-[#FFF9F2] px-4 py-3 dark:border-[#5B4637] dark:bg-[#302820]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B54708] dark:text-[#F0A276]">Auto-fetched from Finished Goods & Component Details</span>
            <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#64748B] shadow-sm dark:bg-[#1e293b] dark:text-[#CBD5E1]">{joinedRows.length} PCR row{joinedRows.length === 1 ? "" : "s"}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#7A6557] dark:text-[#C5B2A5]">System Code, SKU Code, Supplier Name, Component details, Polymer Type and Category of EPR are auto-fetched. Monthly purchase MT, Recycled QTY, Recycled Qrt Amount, Virgin Qty and Virgin Qty Amount are auto-calculated. Enter Recycled % as a whole number (e.g. 25 for 25%); it is converted to 0.25 automatically.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={importInput} type="file" accept=".xlsx,.xls" className="hidden" onChange={(event) => event.target.files?.[0] && void importExcel(event.target.files[0])} />
          {!readOnly && <Button icon={<UploadOutlined />} disabled={saving} onClick={() => importInput.current?.click()}>Upload Excel</Button>}
          <Button icon={<DownloadOutlined />} onClick={exportExcel}>Export Excel</Button>
          {!readOnly && <DeleteAllTableButton table="PCR details" description="Saved and imported PCR values will be cleared. Finished Goods rows will still appear as placeholders."
            disabled={saving || !rows.length} onDelete={() => persist([], "PCR details cleared.")} />}
          {!readOnly && <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => void persist(rows)}>Save All</Button>}
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white dark:border-[#334155] dark:bg-[#1e293b]">
        <Table<JoinedRow>
          rowKey="id"
          columns={columns}
          dataSource={joinedRows}
          loading={saving}
          size="small"
          sticky={{ offsetHeader: 72 }}
          scroll={{ x: 3300 }}
          pagination={{ pageSize: 5, showSizeChanger: true, pageSizeOptions: [5, 10, 20, 50], showTotal: (total) => `${total} PCR rows` }}
          locale={{ emptyText: <div className="py-12 text-sm text-[#667085]">No finished goods rows available. Add products in the Finished Goods / SKU Details tab first.</div> }}
          className="pcr-content-table kavach-table"
        />
      </div>
    </div>
  );
}
