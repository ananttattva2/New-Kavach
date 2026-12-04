"use client";

import DeleteAllTableButton from "@/components/dashboard/DeleteAllTableButton";
import { DeleteOutlined, DownloadOutlined, PlusOutlined, SaveOutlined, UndoOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Input, message, Modal, Popconfirm, Select, Table, type TableColumnsType } from "antd";
import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  SUPPLIER_DETAIL_EXCEL_HEADERS,
  type ComponentDetailRow,
  type FinishedGoodRow,
  type SupplierDetailRow,
} from "@/config/product-compliance";

type Props = {
  registrationId: string;
  plantId: string;
  finishedGoodRows: FinishedGoodRow[];
  componentRows: ComponentDetailRow[];
  initialRows?: SupplierDetailRow[];
  onSaved?: (rows: SupplierDetailRow[]) => void;
  readOnly?: boolean;
  supplierEditMode?: boolean;
};

type SupplierSource = {
  id: string;
  systemCode: string;
  componentCode: string;
  componentDescription: string;
  supplierName: string;
  supplierState: string;
};

type JoinedRow = SupplierDetailRow & SupplierSource;
type ExcelRecord = Record<(typeof SUPPLIER_DETAIL_EXCEL_HEADERS)[number], string | number | Date>;

const fieldClassName = "min-w-0 text-xs";
const selectOptions = (items: readonly string[]) => items.map((value) => ({ label: value, value }));
const emptySupplierRow = (id: string, sourceComponentId = ""): SupplierDetailRow => ({
  id,
  sourceComponentId,
  supplierStatus: "Unregistered",
  foodGrade: "No",
  eprCertificateNumber: "",
  fssaiLicenseNumber: "",
  fssaiValidUpto: "",
});

function getInitialRows(sources: SupplierSource[], initialRows: SupplierDetailRow[] | undefined, supplierEditMode: boolean) {
  const rows = initialRows === undefined
    ? sources.map((source) => emptySupplierRow(source.id, source.id))
    : initialRows.map((row) => ({ ...emptySupplierRow(row.id), ...row }));
  if (!supplierEditMode) return rows;

  const existingSourceIds = new Set(rows.map((row) => row.sourceComponentId));
  return [
    ...rows,
    ...sources
      .filter((source) => !existingSourceIds.has(source.id))
      .map((source) => emptySupplierRow(source.id, source.id)),
  ];
}

function buildSources(finishedGoodRows: FinishedGoodRow[], componentRows: ComponentDetailRow[]): SupplierSource[] {
  const sources = new Map<string, SupplierSource>();

  for (const fg of finishedGoodRows) {
    sources.set(fg.id, {
      id: fg.id,
      systemCode: fg.systemCode ?? "",
      componentCode: fg.componentCode ?? "",
      componentDescription: fg.componentDescription ?? "",
      supplierName: fg.supplierName ?? "",
      supplierState: fg.supplierState ?? "",
    });
  }

  for (const component of componentRows) {
    const existing = sources.get(component.id);
    sources.set(component.id, {
      id: component.id,
      systemCode: existing?.systemCode ?? "",
      componentCode: component.componentCode || existing?.componentCode || "",
      componentDescription: component.componentDescription || existing?.componentDescription || "",
      supplierName: existing?.supplierName ?? "",
      supplierState: existing?.supplierState ?? "",
    });
  }

  return [...sources.values()];
}

function normalizeDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) return `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
  }

  const text = String(value ?? "").trim();
  if (!text) return "";
  const dmy = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) return `${dmy[3]}-${String(dmy[2]).padStart(2, "0")}-${String(dmy[1]).padStart(2, "0")}`;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

export default function SupplierDetailsTable({ registrationId, plantId, finishedGoodRows, componentRows, initialRows, onSaved, readOnly = false, supplierEditMode = false }: Props) {
  const sources = useMemo(() => buildSources(finishedGoodRows, componentRows), [finishedGoodRows, componentRows]);
  const sourceById = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources]);
  const [rows, setRows] = useState<SupplierDetailRow[]>(() => getInitialRows(sources, initialRows, supplierEditMode));
  const [savedRows, setSavedRows] = useState<SupplierDetailRow[]>(() => getInitialRows(sources, initialRows, supplierEditMode));
  const [saving, setSaving] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [messageApi, messageContext] = message.useMessage();
  const importInput = useRef<HTMLInputElement>(null);

  const joinedRows = useMemo<JoinedRow[]>(() => rows.map((row) => ({
    ...(sourceById.get(row.sourceComponentId) ?? {
      id: row.sourceComponentId,
      systemCode: "",
      componentCode: "",
      componentDescription: "",
      supplierName: "",
      supplierState: "",
    }),
    ...row,
  })), [rows, sourceById]);

  function updateRow(id: string, field: keyof SupplierDetailRow, value: string) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row));
  }

  function changeSupplierStatus(id: string, value: SupplierDetailRow["supplierStatus"]) {
    setRows((current) => current.map((row) => row.id === id
      ? { ...row, supplierStatus: value, eprCertificateNumber: value === "Registered" ? row.eprCertificateNumber : "" }
      : row));
  }

  function changeFoodGrade(id: string, value: SupplierDetailRow["foodGrade"]) {
    setRows((current) => current.map((row) => row.id === id
      ? {
          ...row,
          foodGrade: value,
          fssaiLicenseNumber: value === "Yes" ? row.fssaiLicenseNumber : "",
          fssaiValidUpto: value === "Yes" ? row.fssaiValidUpto : "",
        }
      : row));
  }

  async function persist(nextRows: SupplierDetailRow[], successMessage = "Supplier details saved.") {
    setSaving(true);
    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/supplier-details`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: nextRows }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Supplier details could not be saved.");
      const saved = (result.rows ?? nextRows) as SupplierDetailRow[];
      setRows(saved);
      setSavedRows(saved);
      onSaved?.(saved);
      messageApi.success(successMessage);
      return true;
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "Supplier details could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function addSupplier() {
    if (sources.length === 0) {
      messageApi.warning("Add a Finished Good or Component first so the supplier row can fetch its details.");
      return;
    }
    setSelectedSourceId("");
    setAddModalOpen(true);
  }

  async function confirmAddSupplier() {
    if (!selectedSourceId) {
      messageApi.warning("Select a component to fetch its System Code and supplier details.");
      return;
    }
    const next = [...rows, emptySupplierRow(crypto.randomUUID(), selectedSourceId)];
    if (await persist(next, "Supplier row added.")) {
      setAddModalOpen(false);
      setSelectedSourceId("");
    }
  }

  function removeRow(id: string) {
    void persist(rows.filter((row) => row.id !== id), "Supplier row deleted.");
  }

  function undoRow(id: string) {
    const saved = savedRows.find((row) => row.id === id);
    setRows((current) => saved
      ? current.map((row) => row.id === id ? saved : row)
      : current.filter((row) => row.id !== id));
  }

  function exportExcel() {
    const exportRows: ExcelRecord[] = joinedRows.map((row) => ({
      "System Code": row.systemCode,
      "Component Code": row.componentCode,
      "Component Description": row.componentDescription,
      "Name of Supplier": row.supplierName,
      "Supplier State": row.supplierState,
      "Supplier Status": row.supplierStatus,
      "Food Grade": row.foodGrade,
      "EPR Certificate Number": row.eprCertificateNumber,
      "FSSAI Lic No": row.fssaiLicenseNumber,
      "FSSAI Valid Upto": row.fssaiValidUpto,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows, { header: [...SUPPLIER_DETAIL_EXCEL_HEADERS] });
    worksheet["!cols"] = SUPPLIER_DETAIL_EXCEL_HEADERS.map((header) => ({ wch: Math.max(16, Math.min(32, header.length + 4)) }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Supplier Details");
    XLSX.writeFile(workbook, "supplier-details.xlsx");
  }

  async function importExcel(file: File) {
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!worksheet) throw new Error("The workbook does not contain a worksheet.");
      const imported = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: "" });
      if (!imported.length) throw new Error("No supplier rows were found in the first worksheet.");
      const text = (value: unknown) => String(value ?? "").trim();
      const bySystemCode = new Map(sources.filter((source) => source.systemCode).map((source) => [source.systemCode.toLowerCase(), source]));
      const byComponentCode = new Map(sources.filter((source) => source.componentCode).map((source) => [source.componentCode.toLowerCase(), source]));
      const existingBySource = new Map<string, SupplierDetailRow[]>();
      for (const row of rows) {
        if (!row.sourceComponentId) continue;
        existingBySource.set(row.sourceComponentId, [...(existingBySource.get(row.sourceComponentId) ?? []), row]);
      }
      const usedExistingIds = new Set<string>();
      const importedRows = imported.map((record, index) => {
        const systemCode = text(record["System Code"]).toLowerCase();
        const componentCode = text(record["Component Code"]).toLowerCase();
        const source = (systemCode && bySystemCode.get(systemCode)) || (componentCode && byComponentCode.get(componentCode));
        if (!source) throw new Error(`Excel row ${index + 2} does not match a component System Code or Component Code.`);

        const oldRows = existingBySource.get(source.id) ?? [];
        const oldRow = oldRows.find((row) => !usedExistingIds.has(row.id));
        if (oldRow) usedExistingIds.add(oldRow.id);

        const statusText = text(record["Supplier Status"]).toLowerCase();
        if (statusText && statusText !== "registered" && statusText !== "unregistered") {
          throw new Error(`Excel row ${index + 2} has an invalid Supplier Status. Use Registered or Unregistered.`);
        }
        const gradeText = text(record["Food Grade"]).toLowerCase();
        const foodGrade: SupplierDetailRow["foodGrade"] = gradeText === "yes" || gradeText === "food" ? "Yes" : "No";
        const supplierStatus: SupplierDetailRow["supplierStatus"] = statusText === "registered" ? "Registered" : "Unregistered";

        return {
          ...emptySupplierRow(oldRow?.id ?? crypto.randomUUID(), source.id),
          supplierStatus,
          foodGrade,
          eprCertificateNumber: supplierStatus === "Registered" ? text(record["EPR Certificate Number"]) : "",
          fssaiLicenseNumber: foodGrade === "Yes" ? text(record["FSSAI Lic No"]) : "",
          fssaiValidUpto: foodGrade === "Yes" ? normalizeDate(record["FSSAI Valid Upto"]) : "",
        };
      });

      const next = [
        ...rows.filter((row) => !usedExistingIds.has(row.id)),
        ...importedRows,
      ];
      if (next.length > 500) throw new Error("A maximum of 500 supplier rows is allowed per plant.");
      await persist(next, `${imported.length} supplier row${imported.length === 1 ? "" : "s"} imported and saved.`);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The Excel workbook could not be imported.");
    } finally {
      if (importInput.current) importInput.current.value = "";
    }
  }

  const readonlyText = (value: string) => (
    <span className="block min-h-8 rounded-md bg-[#F5F7F5] px-2 py-1.5 text-xs text-[#475569] dark:bg-[#334155] dark:text-[#CBD5E1]">{value || "—"}</span>
  );

  const allColumns: TableColumnsType<JoinedRow> = [
    { title: "#", width: 50, fixed: "left", render: (_value, _row, index) => <span className="font-semibold">{index + 1}</span> },
    {
      title: "System Code",
      width: 210,
      fixed: "left",
      render: (_value, row) => readonlyText(row.systemCode),
    },
    { title: "Component Code", width: 155, render: (_value, row) => readonlyText(row.componentCode) },
    { title: "Component Description", width: 210, render: (_value, row) => readonlyText(row.componentDescription) },
    { title: "Name of Supplier", width: 200, render: (_value, row) => readonlyText(row.supplierName) },
    { title: "Supplier State", width: 155, render: (_value, row) => readonlyText(row.supplierState) },
    {
      title: "Supplier Status",
      width: 150,
      render: (_value, row) => (
        <Select
          value={row.supplierStatus}
          onChange={(value) => changeSupplierStatus(row.id, value)}
          options={selectOptions(["Registered", "Unregistered"])}
          className="w-full text-xs"
          disabled={readOnly && !supplierEditMode}
        />
      ),
    },
    {
      title: "Food Grade",
      width: 120,
      render: (_value, row) => (
        <Select
          value={row.foodGrade}
          onChange={(value) => changeFoodGrade(row.id, value)}
          options={selectOptions(["Yes", "No"])}
          className="w-full text-xs"
          disabled={readOnly && !supplierEditMode}
        />
      ),
    },
    {
      title: "EPR Certificate Number",
      width: 200,
      render: (_value, row) => (
        <Input
          value={row.eprCertificateNumber}
          onChange={(event) => updateRow(row.id, "eprCertificateNumber", event.target.value)}
          placeholder={row.supplierStatus === "Registered" ? "Certificate number" : "Registered only"}
          disabled={(readOnly && !supplierEditMode) || row.supplierStatus !== "Registered"}
          className={fieldClassName}
        />
      ),
    },
    {
      title: "FSSAI Lic No",
      width: 165,
      render: (_value, row) => (
        <Input
          value={row.fssaiLicenseNumber}
          onChange={(event) => updateRow(row.id, "fssaiLicenseNumber", event.target.value)}
          placeholder={row.foodGrade === "Yes" ? "License number" : "Food grade only"}
          disabled={(readOnly && !supplierEditMode) || row.foodGrade !== "Yes"}
          className={fieldClassName}
        />
      ),
    },
    {
      title: "FSSAI Valid Upto",
      width: 165,
      render: (_value, row) => (
        <Input
          type="date"
          value={row.fssaiValidUpto}
          onChange={(event) => updateRow(row.id, "fssaiValidUpto", event.target.value)}
          disabled={(readOnly && !supplierEditMode) || row.foodGrade !== "Yes"}
          className={fieldClassName}
        />
      ),
    },
    {
      title: "Actions",
      width: 142,
      fixed: "right",
      render: (_value, row) => readOnly ? null : (
        <div className="flex gap-1.5">
          <Button type="primary" size="small" icon={<SaveOutlined />} loading={saving} onClick={() => void persist(rows)} aria-label="Save supplier row" />
          <Button size="small" icon={<UndoOutlined />} onClick={() => undoRow(row.id)} aria-label="Undo supplier row changes" />
          <Popconfirm title="Delete this supplier row?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => removeRow(row.id)}>
            <Button danger size="small" icon={<DeleteOutlined />} aria-label="Delete supplier row" />
          </Popconfirm>
        </div>
      ),
    },
  ];
  const columns = supplierEditMode
    ? allColumns.filter((column) => column.title !== "Actions")
    : allColumns;

  return (
    <div className="space-y-3">
      {messageContext}
      <Modal
        open={addModalOpen}
        title="Add Supplier"
        onCancel={() => setAddModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setAddModalOpen(false)}>Cancel</Button>,
          <Button key="add" type="primary" icon={<PlusOutlined />} loading={saving} onClick={() => void confirmAddSupplier()}>Add Supplier</Button>,
        ]}
      >
        <p className="mb-3 text-sm text-[#667085]">Choose a component. System Code, component details, supplier name, and state will be fetched automatically and remain read-only.</p>
        <Select
          value={selectedSourceId || undefined}
          onChange={setSelectedSourceId}
          options={sources.map((source) => ({
            value: source.id,
            label: [source.systemCode, source.componentCode, source.componentDescription].filter(Boolean).join(" | ") || "Component",
          }))}
          placeholder="Select a component"
          className="w-full"
          showSearch
          optionFilterProp="label"
        />
      </Modal>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#EEF2FF] px-4 py-3 dark:bg-[#1E293B]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#4f46e5] dark:text-[#A5B4FC]">Supplier records</span>
            <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#64748B] shadow-sm dark:bg-[#1e293b] dark:text-[#CBD5E1]">{rows.length} supplier row{rows.length === 1 ? "" : "s"}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">{supplierEditMode ? "Update Supplier Status, Food Grade, EPR Certificate Number, and FSSAI details for your supplier rows. Component and supplier identity fields remain read-only." : "Component and supplier identity details are fetched from Finished Goods and Component Details. Certificate and FSSAI fields unlock based on status and food grade."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={importInput} type="file" accept=".xlsx,.xls" className="hidden" onChange={(event) => event.target.files?.[0] && void importExcel(event.target.files[0])} />
          {!readOnly && <Button icon={<UploadOutlined />} onClick={() => importInput.current?.click()}>Upload Excel</Button>}
          <Button icon={<DownloadOutlined />} onClick={exportExcel}>Export Excel</Button>
          {!readOnly && <Button icon={<PlusOutlined />} onClick={addSupplier}>Add Supplier</Button>}
          {!readOnly && !supplierEditMode && <DeleteAllTableButton table="supplier details" description="All saved supplier details in this table will be cleared."
            disabled={saving || !rows.length} onDelete={() => persist([], "Supplier details cleared.")} />}
          {(!readOnly || supplierEditMode) && <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => void persist(rows)}>Save All</Button>}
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
          scroll={{ x: 1920 }}
          pagination={{ pageSize: 5, showSizeChanger: true, pageSizeOptions: [5, 10, 20, 50], showTotal: (total) => `${total} suppliers` }}
          locale={{ emptyText: <div className="py-12 text-sm text-[#667085]">No components available. Add Finished Goods or Component Details first, or select Add Supplier.</div> }}
          className="supplier-details-table kavach-table"
        />
      </div>
    </div>
  );
}
