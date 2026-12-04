"use client";

import DeleteAllTableButton from "@/components/dashboard/DeleteAllTableButton";
import { DownloadOutlined, EyeOutlined, SaveOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Input, message, Select, Table, Tag, type TableColumnsType } from "antd";
import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  CTO_AVAILABILITY_OPTIONS,
  REGISTRATION_STATUS_OPTIONS,
  SUPPLIER_CTO_EXCEL_HEADERS,
  type ComponentDetailRow,
  type FinishedGoodRow,
  type SupplierCtoRow,
  type SupplierDetailRow,
} from "@/config/product-compliance";
import { buildSupplierSources, rowsForUniqueSuppliers, type SupplierSource } from "@/lib/supplier-cto";

type Props = {
  registrationId: string;
  plantId: string;
  finishedGoodRows: FinishedGoodRow[];
  componentRows: ComponentDetailRow[];
  supplierRows: SupplierDetailRow[];
  initialRows?: SupplierCtoRow[];
  onSaved?: (rows: SupplierCtoRow[]) => void;
  readOnly?: boolean;
};

type JoinedRow = SupplierCtoRow & SupplierSource;
type ExcelRecord = Record<(typeof SUPPLIER_CTO_EXCEL_HEADERS)[number], string | number>;

const fieldClassName = "min-w-0 text-xs";
const selectOptions = (items: readonly string[]) => items.map((value) => ({ label: value, value }));

function isCtoExpired(validUpto: string): boolean {
  if (!validUpto) return false;
  const date = new Date(validUpto);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() < Date.now();
}

export default function SupplierCtoTable({ registrationId, plantId, finishedGoodRows, componentRows, supplierRows, initialRows, onSaved, readOnly = false }: Props) {
  const supplierSources = useMemo(
    () => buildSupplierSources(finishedGoodRows, componentRows, supplierRows),
    [finishedGoodRows, componentRows, supplierRows],
  );

  // Ensure every unique supplier has exactly one CTO row. Component-level
  // duplicates are collapsed and any existing CTO values are merged.
  const [rows, setRows] = useState<SupplierCtoRow[]>(() => {
    return rowsForUniqueSuppliers(supplierSources, initialRows ?? []);
  });
  const [savedRows, setSavedRows] = useState<SupplierCtoRow[]>(() => rows);
  const [saving, setSaving] = useState(false);
  const [messageApi, messageContext] = message.useMessage();
  const importInput = useRef<HTMLInputElement>(null);

  const joinedRows = useMemo<JoinedRow[]>(() => rows.map((row) => ({
    ...(supplierSources.get(row.sourceSupplierId) ?? {
      id: row.sourceSupplierId,
      memberSupplierIds: [row.sourceSupplierId],
      identityKey: `row:${row.sourceSupplierId}`,
      supplierName: "",
      supplierState: "",
      supplierStatus: "Unregistered" as const,
      eprCertificateNumber: "",
    }),
    ...row,
  })), [rows, supplierSources]);

  function updateRow(id: string, field: keyof SupplierCtoRow, value: string) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row));
  }

  // Registered suppliers are automatically "Approved"; only unregistered
  // suppliers allow a manual registration-status selection.
  function resolveRegistrationStatus(row: JoinedRow): "Approved" | "In Progress" | "Pending" {
    return row.supplierStatus === "Registered" ? "Approved" : row.registrationStatus;
  }

  async function persist(nextRows: SupplierCtoRow[], successMessage = "Supplier CTO details saved.") {
    setSaving(true);
    try {
      // Force the registration status to Approved for registered suppliers
      // before sending to the server.
      const normalized = nextRows.map((row) => {
        const source = supplierSources.get(row.sourceSupplierId);
        return source?.supplierStatus === "Registered"
          ? { ...row, registrationStatus: "Approved" as const }
          : row;
      });
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/supplier-cto`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: normalized }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The supplier CTO details could not be saved.");
      const visibleRows = normalized.length ? normalized : rowsForUniqueSuppliers(supplierSources, []);
      setRows(visibleRows);
      setSavedRows(visibleRows);
      onSaved?.(normalized);
      messageApi.success(successMessage);
      return true;
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The supplier CTO details could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function undoRow(id: string) {
    const saved = savedRows.find((row) => row.id === id);
    setRows((current) => current.map((row) => row.id === id && saved ? saved : row));
  }

  async function uploadCto(row: JoinedRow, file: File) {
    try {
      const fileKey = `cto-${row.id}`;
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/${fileKey}`, {
        method: "POST",
        body: formData,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The CTO document could not be uploaded.");
      updateRow(row.id, "ctoFileId", result.fileId);
      updateRow(row.id, "ctoFileName", result.fileName);
      messageApi.success("CTO document uploaded.");
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The CTO document could not be uploaded.");
    }
  }

  function exportExcel() {
    const exportRows: ExcelRecord[] = joinedRows.map((row) => ({
      "Supplier Name": row.supplierName,
      "Supplier Status": row.supplierStatus,
      "Registration Status": resolveRegistrationStatus(row),
      "EPR Certificate Number": row.supplierStatus === "Registered" ? row.eprCertificateNumber : "",
      "CTO AV/NA": row.ctoAvailability,
      "CTO Plant No": row.ctoPlantNo,
      "CTO Plant Name": row.ctoPlantName,
      "CTO Start Date": row.ctoStartDate,
      "CTO Valid Upto": row.ctoValidUpto,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows, { header: [...SUPPLIER_CTO_EXCEL_HEADERS] });
    worksheet["!cols"] = SUPPLIER_CTO_EXCEL_HEADERS.map((header) => ({ wch: Math.max(16, Math.min(32, header.length + 4)) }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Supplier CTO Check");
    XLSX.writeFile(workbook, "supplier-cto-check.xlsx");
  }

  const readonlyText = (value: string) => (
    <span className="block min-h-8 rounded-md bg-[#F5F7F5] px-2 py-1.5 text-xs text-[#475569] dark:bg-[#334155] dark:text-[#CBD5E1]">{value || "—"}</span>
  );

  const statusTag = (status: string) => (
    <Tag color={status === "Registered" ? "geekblue" : "gold"} className="m-0 text-xs">{status}</Tag>
  );

  const columns: TableColumnsType<JoinedRow> = [
    { title: "#", width: 50, fixed: "left", render: (_value, _row, index) => <span className="font-semibold">{index + 1}</span> },
    { title: "Supplier Name", width: 220, fixed: "left", render: (_value, row) => readonlyText(row.supplierName) },
    { title: "Supplier Status", width: 150, render: (_value, row) => statusTag(row.supplierStatus) },
    {
      title: "Registration Status",
      width: 170,
      render: (_value, row) => row.supplierStatus === "Registered" ? (
        <Tag color="geekblue" className="m-0 text-xs">Approved</Tag>
      ) : (
        <Select
          value={row.registrationStatus}
          onChange={(value) => updateRow(row.id, "registrationStatus", value)}
          options={selectOptions(REGISTRATION_STATUS_OPTIONS)}
          className="w-full text-xs"
          disabled={readOnly}
        />
      ),
    },
    {
      title: "EPR Certificate Number",
      width: 180,
      render: (_value, row) => readonlyText(row.supplierStatus === "Registered" ? row.eprCertificateNumber : ""),
    },
    {
      title: "CTO AV/NA",
      width: 150,
      render: (_value, row) => (
        <Select
          value={row.ctoAvailability}
          onChange={(value) => updateRow(row.id, "ctoAvailability", value)}
          options={selectOptions(CTO_AVAILABILITY_OPTIONS)}
          className="w-full text-xs"
          disabled={readOnly}
        />
      ),
    },
    { title: "CTO Plant No", width: 140, render: (_value, row) => (
      <Input value={row.ctoPlantNo} onChange={(event) => updateRow(row.id, "ctoPlantNo", event.target.value)} placeholder="Plant no" readOnly={readOnly} className={fieldClassName} />
    ) },
    { title: "CTO Plant Name", width: 170, render: (_value, row) => (
      <Input value={row.ctoPlantName} onChange={(event) => updateRow(row.id, "ctoPlantName", event.target.value)} placeholder="Plant name" readOnly={readOnly} className={fieldClassName} />
    ) },
    { title: "CTO Start Date", width: 160, render: (_value, row) => (
      <Input type="date" value={row.ctoStartDate} onChange={(event) => updateRow(row.id, "ctoStartDate", event.target.value)} readOnly={readOnly} className={fieldClassName} />
    ) },
    {
      title: "CTO Valid Upto",
      width: 180,
      render: (_value, row) => (
        <div className="space-y-1">
          <Input type="date" value={row.ctoValidUpto} onChange={(event) => updateRow(row.id, "ctoValidUpto", event.target.value)} readOnly={readOnly} className={fieldClassName} />
          {isCtoExpired(row.ctoValidUpto) && <Tag color="red" className="m-0 text-[10px]">CTO Expired</Tag>}
        </div>
      ),
    },
    {
      title: "Upload CTO/CCA",
      width: 160,
      render: (_value, row) => (
        <div className="flex flex-col gap-1">
          {!readOnly && (
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="hidden"
              id={`cto-upload-${row.id}`}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadCto(row, file);
                event.target.value = "";
              }}
            />
          )}
          {!readOnly && (
            <label htmlFor={`cto-upload-${row.id}`}>
              <Button icon={<UploadOutlined />} size="small" className="cursor-pointer">Upload</Button>
            </label>
          )}
          {row.ctoFileName && (
            <a
              href={`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/files/cto-${row.id}?fileId=${row.ctoFileId}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs text-[#4f46e5] hover:underline"
            >
              <EyeOutlined /> View
            </a>
          )}
          {row.ctoFileName && <span className="truncate text-[10px] text-[#667085]" title={row.ctoFileName}>{row.ctoFileName}</span>}
        </div>
      ),
    },
    {
      title: "Action",
      width: 142,
      fixed: "right",
      render: (_value, row) => readOnly ? null : (
        <div className="flex gap-1.5">
          <Button type="primary" size="small" icon={<SaveOutlined />} loading={saving} onClick={() => void persist(rows)} aria-label="Save CTO row" />
          <Button size="small" onClick={() => undoRow(row.id)} aria-label="Undo CTO row changes">Undo</Button>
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
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B54708] dark:text-[#F0A276]">Auto-fetched from Supplier Details</span>
            <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#64748B] shadow-sm dark:bg-[#1e293b] dark:text-[#CBD5E1]">{joinedRows.length} unique supplier{joinedRows.length === 1 ? "" : "s"}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#7A6557] dark:text-[#C5B2A5]">Supplier Name and Supplier Status are fetched from the Supplier Details tab. Registered suppliers are automatically marked Approved; unregistered suppliers can be set to Approved, In Progress, or Pending.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={importInput} type="file" accept=".xlsx,.xls" className="hidden" onChange={(event) => {
            // Import not yet wired; placeholder for future bulk import.
            event.target.value = "";
          }} />
          <Button icon={<DownloadOutlined />} onClick={exportExcel}>Export Excel</Button>
          {!readOnly && <DeleteAllTableButton table="supplier CTO details" description="Saved CTO checks will be cleared. Suppliers will still appear with default values."
            disabled={saving || !rows.length} onDelete={() => persist([], "Supplier CTO details cleared.")} />}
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
          scroll={{ x: 2100 }}
          pagination={{ pageSize: 5, showSizeChanger: true, pageSizeOptions: [5, 10, 20, 50], showTotal: (total) => `${total} suppliers` }}
          locale={{ emptyText: <div className="py-12 text-sm text-[#667085]">No supplier rows available. Add suppliers in the Supplier Details tab first.</div> }}
          className="supplier-cto-table kavach-table"
        />
      </div>
    </div>
  );
}
