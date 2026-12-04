"use client";

import { DeleteOutlined, DownloadOutlined, PlusOutlined, SaveOutlined, UndoOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Input, message, Popconfirm, Select, Table, type TableColumnsType } from "antd";
import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  CATEGORY_II_TYPE_OPTIONS,
  CATEGORY_OF_EPR_OPTIONS,
  COMPONENT_DETAIL_EXCEL_HEADERS,
  CONTAINER_CAPACITY_OPTIONS,
  MONOLAYER_MULTILAYER_OPTIONS,
  POLYMER_TYPE_OPTIONS,
  type ComponentDetailRow,
  type FinishedGoodRow,
} from "@/config/product-compliance";

type Props = {
  registrationId: string;
  plantId: string;
  finishedGoodRows: FinishedGoodRow[];
  initialRows: ComponentDetailRow[];
  onSaved?: (rows: ComponentDetailRow[]) => void;
  readOnly?: boolean;
  supplierEditMode?: boolean;
};

type JoinedRow = FinishedGoodRow & ComponentDetailRow;
type ExcelRecord = Record<(typeof COMPONENT_DETAIL_EXCEL_HEADERS)[number], string | number>;

const fieldClassName = "min-w-0 text-xs";
const selectOptions = (items: readonly string[]) => items.map((value) => ({ label: value, value }));

function emptyComponentRow(id: string): ComponentDetailRow {
  return {
    id,
    componentCode: "",
    componentDescription: "",
    polymerType: "",
    componentPolymer: "",
    polymerCode: "",
    categoryOfEpr: "",
    categoryIiType: "",
    containerCapacity: "",
    monolayerMultilayer: "",
    thicknessMicron: "",
  };
}

// Placeholder identity fields for component rows that are not tied to a Finished Good.
function emptyFinishedGoodFields(id: string): FinishedGoodRow {
  return {
    id,
    systemCode: "",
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

// Support legacy rows that used the old "category" field name.
function normalizeRows(raw: ComponentDetailRow[]): ComponentDetailRow[] {
  return raw.map((row) => {
    const next: ComponentDetailRow = { ...emptyComponentRow(row.id), ...row };
    if (!next.categoryOfEpr && (row as unknown as { category?: string }).category) {
      next.categoryOfEpr = (row as unknown as { category: string }).category;
    }
    return next;
  });
}

export default function ComponentDetailsTable({ registrationId, plantId, finishedGoodRows, initialRows, onSaved, readOnly = false, supplierEditMode = false }: Props) {
  const [rows, setRows] = useState<ComponentDetailRow[]>(() => normalizeRows(initialRows));
  const [savedRows, setSavedRows] = useState<ComponentDetailRow[]>(() => normalizeRows(initialRows));
  const [saving, setSaving] = useState(false);
  const [messageApi, messageContext] = message.useMessage();
  const importInput = useRef<HTMLInputElement>(null);
  const importedCount = savedRows.filter((row) => row.importedFromExcel).length;

  const fgIdSet = useMemo(() => new Set(finishedGoodRows.map((fg) => fg.id)), [finishedGoodRows]);

  // Join FG rows with their component detail rows by id, and append standalone component
  // rows (added manually or imported) that are not tied to a Finished Good.
  const joinedRows = useMemo<JoinedRow[]>(() => {
    const byId = new Map(rows.map((row) => [row.id, row]));
    const fromFinishedGoods = finishedGoodRows.map((fg) => ({ ...(byId.get(fg.id) ?? emptyComponentRow(fg.id)), ...fg }));
    const standalone = rows
      .filter((row) => !fgIdSet.has(row.id))
      .map((row) => ({ ...emptyFinishedGoodFields(row.id), ...row }));
    return [...fromFinishedGoods, ...standalone];
  }, [finishedGoodRows, rows, fgIdSet]);

  function getOrCreateRow(current: ComponentDetailRow[], id: string): ComponentDetailRow {
    return current.find((row) => row.id === id) ?? emptyComponentRow(id);
  }

  function updateRow(id: string, field: keyof ComponentDetailRow, value: string) {
    setRows((current) => {
      const existing = current.find((row) => row.id === id);
      if (existing) {
        return current.map((row) => row.id === id ? { ...row, [field]: value } : row);
      }
      return [...current, { ...emptyComponentRow(id), [field]: value }];
    });
  }

  // When Polymer Type changes, auto-fill Component Polymer with the same value.
  // "Others" is an exception — the user enters Component Polymer manually.
  function onPolymerTypeChange(id: string, value: string) {
    if (supplierEditMode) {
      updateRow(id, "polymerType", value);
      return;
    }

    setRows((current) => {
      const row = getOrCreateRow(current, id);
      const updated: ComponentDetailRow = value === "Others"
        ? { ...row, polymerType: value }
        : { ...row, polymerType: value, componentPolymer: value };
      return current.some((r) => r.id === id)
        ? current.map((r) => r.id === id ? updated : r)
        : [...current, updated];
    });
  }

  // Warn the user (without blocking) when Component Polymer differs from Polymer Type.
  // "Others" is exempt because the user specifies the polymer manually.
  function onComponentPolymerChange(id: string, value: string) {
    setRows((current) => {
      const row = getOrCreateRow(current, id);
      if (row.polymerType && row.polymerType !== "Others" && value && value.trim().toLowerCase() !== row.polymerType.trim().toLowerCase()) {
        messageApi.warning(`Component Polymer "${value}" does not match Polymer Type "${row.polymerType}".`);
      }
      return current.some((r) => r.id === id)
        ? current.map((r) => r.id === id ? { ...r, componentPolymer: value } : r)
        : [...current, { ...row, componentPolymer: value }];
    });
  }

  // When Category of EPR changes, clear dependent fields that no longer apply.
  function onCategoryOfEprChange(id: string, value: string) {
    setRows((current) => {
      const row = getOrCreateRow(current, id);
      const updated: ComponentDetailRow = { ...row, categoryOfEpr: value };
      if (value !== "Category II") updated.categoryIiType = "";
      if (value !== "Category I") updated.containerCapacity = "";
      return current.some((r) => r.id === id)
        ? current.map((r) => r.id === id ? updated : r)
        : [...current, updated];
    });
  }

  async function persist(nextRows: ComponentDetailRow[] | null, successMessage = "Component details saved.") {
    setSaving(true);
    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}/product-compliance/${encodeURIComponent(plantId)}/component-details`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextRows === null ? { action: "delete-excel-imports" } : { rows: nextRows }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The table could not be saved.");
      const saved = normalizeRows(result.rows ?? nextRows ?? []);
      if (nextRows === null) setRows((current) => current.filter((row) => !row.importedFromExcel));
      else setRows(saved);
      setSavedRows(saved);
      onSaved?.(saved);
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
    void persist(next, "Component detail row deleted.");
  }

  // Warn (without blocking) when Component Polymer differs from Polymer Type.
  // "Others" is exempt because the user specifies the polymer manually.
  function polymerMismatches(source: ComponentDetailRow[]) {
    return source.filter((row) => {
      const type = row.polymerType.trim();
      const polymer = row.componentPolymer.trim();
      return type && type !== "Others" && polymer && type.toLowerCase() !== polymer.toLowerCase();
    });
  }

  function notifyPolymerMismatches(source: ComponentDetailRow[], context: string) {
    const mismatches = polymerMismatches(source);
    if (!mismatches.length) return;
    messageApi.warning(`${mismatches.length} row${mismatches.length === 1 ? "" : "s"} ${context}: Component Polymer does not match Polymer Type. These rows are still saved.`);
  }

  function addComponent() {
    const id = crypto.randomUUID();
    const next = [...rows, emptyComponentRow(id)];
    void persist(next, "Component row added.");
  }

  function exportExcel() {
    const exportRows: ExcelRecord[] = joinedRows.map((row) => ({
      "System Code": row.systemCode,
      "SKU Code": row.fgCode,
      "Component Code": row.componentCode,
      "Component Description": row.componentDescription,
      "Supplier Name": row.supplierName,
      "Polymer Type": row.polymerType,
      "Component Polymer": row.componentPolymer,
      "Polymer Code": row.polymerCode,
      "Category of EPR": row.categoryOfEpr,
      "Category II Type": row.categoryIiType,
      "Container Capacity": row.containerCapacity,
      "Monolayer / Multilayer": row.monolayerMultilayer,
      "Thickness (Micron)": row.thicknessMicron,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows, { header: [...COMPONENT_DETAIL_EXCEL_HEADERS] });
    worksheet["!cols"] = COMPONENT_DETAIL_EXCEL_HEADERS.map((header) => ({ wch: Math.max(16, Math.min(32, header.length + 4)) }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Component Details");
    XLSX.writeFile(workbook, `component-details.xlsx`);
  }

  async function importExcel(file: File) {
    try {
      const workbook = XLSX.read(await file.arrayBuffer());
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!worksheet) throw new Error("The workbook does not contain a worksheet.");
      const imported = XLSX.utils.sheet_to_json<ExcelRecord>(worksheet, { defval: "" });
      if (!imported.length) throw new Error("No component rows were found in the first worksheet.");

      const text = (value: unknown) => String(value ?? "").trim();
      // Match an imported row to an existing Finished Good by Component Code so its detail row updates in place.
      const fgByComponentCode = new Map(
        finishedGoodRows.filter((fg) => fg.componentCode.trim()).map((fg) => [fg.componentCode.trim().toLowerCase(), fg]),
      );

      const appended = imported.map((record) => {
        const componentCode = text(record["Component Code"]);
        const matchedFg = componentCode ? fgByComponentCode.get(componentCode.toLowerCase()) : undefined;
        const row = emptyComponentRow(matchedFg ? matchedFg.id : crypto.randomUUID());
        return {
          ...row,
          importedFromExcel: true,
          componentCode: matchedFg ? matchedFg.componentCode : componentCode,
          componentDescription: matchedFg ? matchedFg.componentDescription : text(record["Component Description"]),
          polymerType: text(record["Polymer Type"]),
          componentPolymer: text(record["Component Polymer"]),
          polymerCode: text(record["Polymer Code"]),
          categoryOfEpr: text(record["Category of EPR"]),
          categoryIiType: text(record["Category II Type"]),
          containerCapacity: text(record["Container Capacity"]),
          monolayerMultilayer: text(record["Monolayer / Multilayer"]),
          thicknessMicron: text(record["Thickness (Micron)"]),
        } satisfies ComponentDetailRow;
      });

      const incoming = new Map(appended.map((row) => [row.id, row]));
      const next = [...rows.filter((row) => !incoming.has(row.id)), ...incoming.values()];
      const saved = await persist(next, `${imported.length} component row${imported.length === 1 ? "" : "s"} imported and saved.`);
      if (saved) notifyPolymerMismatches(next, "imported");
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "The Excel workbook could not be imported.");
    } finally {
      if (importInput.current) importInput.current.value = "";
    }
  }

  async function saveAll() {
    const saved = await persist(rows);
    if (saved) notifyPolymerMismatches(rows, "saved");
  }

  const readonlyText = (value: string) => (
    <span className="block rounded-md bg-[#F5F7F5] px-2 py-1.5 text-xs text-[#475569] dark:bg-[#334155] dark:text-[#CBD5E1]">{value || "—"}</span>
  );

  const allColumns: TableColumnsType<JoinedRow> = [
    { title: "#", width: 50, fixed: "left", render: (_value, _row, index) => <span className="font-semibold">{index + 1}</span> },
    { title: "System Code", dataIndex: "systemCode", width: 190, fixed: "left", render: (_value, row) => readonlyText(row.systemCode) },
    { title: "SKU Code", dataIndex: "fgCode", width: 160, fixed: "left", render: (_value, row) => readonlyText(row.fgCode) },
    {
      title: "Component Code",
      dataIndex: "componentCode",
      width: 190,
      render: (_value, row) => fgIdSet.has(row.id)
        ? readonlyText(row.componentCode)
        : <Input value={row.componentCode} onChange={(event) => updateRow(row.id, "componentCode", event.target.value)} placeholder="Component code" readOnly={readOnly} className={fieldClassName} />,
    },
    {
      title: "Component Description",
      dataIndex: "componentDescription",
      width: 240,
      render: (_value, row) => fgIdSet.has(row.id)
        ? readonlyText(row.componentDescription)
        : <Input value={row.componentDescription} onChange={(event) => updateRow(row.id, "componentDescription", event.target.value)} placeholder="Component description" readOnly={readOnly} className={fieldClassName} />,
    },
    { title: "Supplier Name", dataIndex: "supplierName", width: 220, render: (_value, row) => readonlyText(row.supplierName) },
    {
      title: "Polymer Type",
      width: 160,
      render: (_value, row) => (
        <Select
          value={String(row.polymerType ?? "") || undefined}
          onChange={(value) => onPolymerTypeChange(row.id, value)}
          options={selectOptions(POLYMER_TYPE_OPTIONS)}
          placeholder="Select"
          className="w-full text-xs"
          showSearch
          optionFilterProp="label"
          disabled={readOnly && !supplierEditMode}
        />
      ),
    },
    {
      title: "Component Polymer",
      width: 170,
      render: (_value, row) => (
        <Input
          value={String(row.componentPolymer ?? "")}
          onChange={(event) => onComponentPolymerChange(row.id, event.target.value)}
          placeholder="Component polymer"
          readOnly={readOnly}
          className={fieldClassName}
        />
      ),
    },
    { title: "Polymer Code", width: 160, render: (_value, row) => (
      <Input
        value={String(row.polymerCode ?? "")}
        onChange={(event) => updateRow(row.id, "polymerCode", event.target.value)}
        placeholder="Polymer code"
        readOnly={readOnly && !supplierEditMode}
        className={fieldClassName}
      />
    ) },
    {
      title: "Category of EPR",
      width: 180,
      render: (_value, row) => (
        <Select
          value={String(row.categoryOfEpr ?? "") || undefined}
          onChange={(value) => onCategoryOfEprChange(row.id, value)}
          options={selectOptions(CATEGORY_OF_EPR_OPTIONS)}
          placeholder="Select"
          className="w-full text-xs"
          showSearch
          optionFilterProp="label"
          disabled={readOnly && !supplierEditMode}
        />
      ),
    },
    {
      title: "Category II Type",
      width: 220,
      render: (_value, row) => (
        <Select
          value={String(row.categoryIiType ?? "") || undefined}
          onChange={(value) => updateRow(row.id, "categoryIiType", value)}
          options={selectOptions(CATEGORY_II_TYPE_OPTIONS)}
          placeholder="Select"
          className="w-full text-xs"
          showSearch
          optionFilterProp="label"
          disabled={(readOnly && !supplierEditMode) || row.categoryOfEpr !== "Category II"}
        />
      ),
    },
    {
      title: "Container Capacity",
      width: 210,
      render: (_value, row) => (
        <Select
          value={String(row.containerCapacity ?? "") || undefined}
          onChange={(value) => updateRow(row.id, "containerCapacity", value)}
          options={selectOptions(CONTAINER_CAPACITY_OPTIONS)}
          placeholder="Select"
          className="w-full text-xs"
          showSearch
          optionFilterProp="label"
          disabled={(readOnly && !supplierEditMode) || row.categoryOfEpr !== "Category I"}
        />
      ),
    },
    {
      title: "Monolayer / Multilayer",
      width: 200,
      render: (_value, row) => (
        <Select
          value={String(row.monolayerMultilayer ?? "") || undefined}
          onChange={(value) => updateRow(row.id, "monolayerMultilayer", value)}
          options={selectOptions(MONOLAYER_MULTILAYER_OPTIONS)}
          placeholder="Select"
          className="w-full text-xs"
          showSearch
          optionFilterProp="label"
          disabled={readOnly && !supplierEditMode}
        />
      ),
    },
    {
      title: "Thickness (Micron)",
      width: 170,
      render: (_value, row) => (
        <Input
          value={String(row.thicknessMicron ?? "")}
          onChange={(event) => updateRow(row.id, "thicknessMicron", event.target.value)}
          placeholder="Micron"
          readOnly={readOnly && !supplierEditMode}
          className={fieldClassName}
        />
      ),
    },
    {
      title: "Actions", width: 142, fixed: "right",
      render: (_value, row) => readOnly ? null : (
        <div className="flex gap-1.5">
          <Button type="primary" size="small" icon={<SaveOutlined />} onClick={() => void persist(rows)} aria-label="Save table" />
          <Button size="small" icon={<UndoOutlined />} onClick={() => undoRow(row.id)} aria-label="Undo row changes" />
          <Popconfirm title="Delete this component detail row?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => removeRow(row.id)}>
            <Button danger size="small" icon={<DeleteOutlined />} aria-label="Delete row" />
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0DDC9] bg-[#FFF9F2] px-4 py-3 dark:border-[#5B4637] dark:bg-[#302820]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B54708] dark:text-[#F0A276]">Auto-fetched from Finished Goods</span>
            <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#64748B] shadow-sm dark:bg-[#1e293b] dark:text-[#CBD5E1]">{joinedRows.length} component row{joinedRows.length === 1 ? "" : "s"}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#7A6557] dark:text-[#C5B2A5]">{supplierEditMode ? "Update Polymer Type, Polymer Code, EPR category, category-specific details, layer type, and thickness for your components. Product and component identity fields remain read-only." : "Rows are auto-fetched from Finished Goods. Add extra components manually or upload an Excel workbook — component code and description are editable on manual rows. Polymer Type auto-fills Component Polymer; a warning is shown if they differ but saving is never blocked. Category II Type is enabled only for Category II, and Container Capacity only for Category I."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={importInput} type="file" accept=".xlsx,.xls" className="hidden" onChange={(event) => event.target.files?.[0] && void importExcel(event.target.files[0])} />
          {!readOnly && <Button icon={<UploadOutlined />} onClick={() => importInput.current?.click()}>Upload Excel</Button>}
          <Button icon={<DownloadOutlined />} onClick={exportExcel}>Export Excel</Button>
          {!readOnly && <Button icon={<PlusOutlined />} onClick={addComponent}>Add Component</Button>}
          {!readOnly && !supplierEditMode && (
            <Popconfirm title="Delete all Excel imports for this plant?"
              description="Imported details will be cleared. Finished Goods and separately added rows will stay."
              okText="Delete all" okButtonProps={{ danger: true }}
              onConfirm={() => persist(null, "Imported component details deleted.")}>
              <Button danger disabled={saving || importedCount === 0} icon={<DeleteOutlined />}
                title={importedCount === 0 ? "No tracked Excel imports to delete" : undefined}>Delete All Excel Imports</Button>
            </Popconfirm>
          )}
          {(!readOnly || supplierEditMode) && <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => void saveAll()}>Save All</Button>}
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
          scroll={{ x: 2650 }}
          pagination={{ pageSize: 5, showSizeChanger: true, pageSizeOptions: [5, 10, 20, 50], showTotal: (total) => `${total} components` }}
          locale={{ emptyText: <div className="py-12 text-sm text-[#667085]">No component rows yet. Add products in the Finished Goods / SKU Details tab, select Add Component, or upload an Excel workbook.</div> }}
          className="component-details-table kavach-table"
        />
      </div>
    </div>
  );
}
