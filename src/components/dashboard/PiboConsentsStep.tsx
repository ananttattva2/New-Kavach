"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import Icon from "@/components/dashboard/Icon";
import {
  PIBO_CONSENT_CATEGORIES,
  PIBO_CTO_CCA_TYPES,
  PIBO_CTO_REGULATIONS,
  PIBO_CGWA_REQUIREMENTS,
  PIBO_INDUSTRY_TYPES,
  PIBO_UOM_OPTIONS,
  PIBO_WATER_SOURCES,
  type PiboAirRegulation,
  type PiboConsentData,
  type PiboContactDetails,
  type PiboCtePlantDetail,
  type PiboCtoPlantDetail,
  type PiboHazardousWasteRegulation,
  type PiboProductionCapacity,
  type PiboWaterRegulation,
} from "@/config/pibo-registration";
import { DocumentFileControl } from "@/components/dashboard/PiboRegistrationSteps";

const INPUT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-[#D0D5DD] bg-white px-2.5 text-[11px] text-[#344054] outline-none transition placeholder:text-[#98A2B3] hover:border-[#94A3B8] focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/15 dark:border-[#334155] dark:bg-[#171c2c] dark:text-[#E2E8F0]";
const SELECT_CLASS = `${INPUT_CLASS} pr-6`;
const SECTION_CLASS = "overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(23,43,36,0.045)] dark:border-[#334155] dark:bg-[#171c2c]";
const HEAD_CELL_CLASS =
  "border-b border-[#E2E8F0] bg-[#F8FAF9] px-3 py-2.5 text-left text-[9px] font-bold uppercase tracking-[0.045em] text-[#475467] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1]";
const BODY_CELL_CLASS = "border-b border-[#F1F5F9] px-3 py-3 align-top text-[11px] text-[#475467] dark:border-[#334155] dark:text-[#CBD5E1]";

function createContact(): PiboContactDetails {
  return { name: "", designation: "", phone: "", email: "" };
}

export function createCtePlantDetail(index: number): PiboCtePlantDetail {
  return {
    id: crypto.randomUUID(),
    plantName: `Plant ${index + 1}`,
    consentNumber: "",
    category: "",
    issueDate: "",
    validUpto: "",
    plantLocation: "",
    plantAddress: "",
    factoryHead: createContact(),
    contactPerson: createContact(),
    fileId: "",
  };
}

export function createCtoPlantDetail(index: number): PiboCtoPlantDetail {
  return {
    id: crypto.randomUUID(),
    consentType: "",
    plantName: `Plant ${index + 1}`,
    industryType: "",
    category: "",
    consentOrderNumber: "",
    issueDate: "",
    validUpto: "",
    plantLocation: "",
    plantAddress: "",
    factoryHead: createContact(),
    contactPerson: createContact(),
    fileId: "",
  };
}

function newCapacity(): PiboProductionCapacity {
  return { id: crypto.randomUUID(), plantName: "", productName: "", quantity: "", uom: "" };
}

function newWaterRegulation(): PiboWaterRegulation {
  return { id: crypto.randomUUID(), plantName: "", description: "", permittedQuantity: "", uom: "" };
}

function newAirRegulation(): PiboAirRegulation {
  return { id: crypto.randomUUID(), plantName: "", parameters: "", permissibleLimit: "", uom: "" };
}

function newHazardousWasteRegulation(): PiboHazardousWasteRegulation {
  return { id: crypto.randomUUID(), plantName: "", wasteName: "", disposalFacility: "", quantity: "", uom: "" };
}

function CompactInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <input
      aria-label={label}
      type={type}
      value={value}
      placeholder={placeholder ?? label}
      onChange={(event) => onChange(event.target.value)}
      className={INPUT_CLASS}
    />
  );
}

function CompactSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={SELECT_CLASS}
    >
      <option value="">Select</option>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  );
}

function TableSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={SECTION_CLASS}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3 dark:border-[#334155]">
        <h3 className="text-xs font-bold text-[#344054] dark:text-[#E2E8F0]">{title}</h3>
        {action && <div className="max-w-full">{action}</div>}
      </div>
      {children}
    </section>
  );
}

function AddRowButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="kj-focus-ring inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-3 text-[10px] font-bold text-[#4F46E5] transition hover:border-[#A5B4FC] hover:bg-[#EEF2FF] dark:border-[#4338CA] dark:bg-[#1E293B] dark:text-[#C7D2FE]"
    >
      <span className="text-sm leading-none">+</span>
      Add Row
    </button>
  );
}

function RemoveRowButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="kj-focus-ring flex h-7 w-7 items-center justify-center rounded bg-[#FEF3F2] text-[#B42318] transition hover:bg-[#FEE4E2] dark:bg-[#3B2925] dark:text-[#F2A7A0]"
    >
      <Icon name="close" className="h-3.5 w-3.5" />
    </button>
  );
}

function ContactCell({
  label,
  value,
  onChange,
  includeDesignation = false,
}: {
  label: string;
  value: PiboContactDetails;
  onChange: (value: PiboContactDetails) => void;
  includeDesignation?: boolean;
}) {
  function update(field: keyof PiboContactDetails, fieldValue: string) {
    onChange({ ...value, [field]: fieldValue });
  }

  return (
    <div className="grid min-w-[210px] grid-cols-2 gap-1.5">
      <CompactInput label={`${label} name`} value={value.name} onChange={(next) => update("name", next)} placeholder="Name" />
      {includeDesignation && (
        <CompactInput label={`${label} designation`} value={value.designation} onChange={(next) => update("designation", next)} placeholder="Desig." />
      )}
      <CompactInput label={`${label} phone`} value={value.phone} onChange={(next) => update("phone", next)} placeholder="Phone" />
      <CompactInput label={`${label} email`} value={value.email} onChange={(next) => update("email", next)} placeholder="Email" />
    </div>
  );
}

function PlantOptions({ plantNames }: { plantNames: string[] }) {
  return (
    <>
      <option value="">Select Plant</option>
      {plantNames.map((name, index) => <option key={`${name}-${index}`}>{name}</option>)}
    </>
  );
}

function CapacityTable({
  title,
  rows,
  plantNames,
  onChange,
  onAdd,
  onRemove,
  onReplace,
}: {
  title: string;
  rows: PiboProductionCapacity[];
  plantNames: string[];
  onChange: (id: string, field: keyof PiboProductionCapacity, value: string) => void;
  onAdd: () => string;
  onRemove: (id: string) => void;
  onReplace: (row: PiboProductionCapacity) => void;
}) {
  const [editingRows, setEditingRows] = useState<Set<string>>(() => new Set());
  const snapshots = useRef(new Map<string, PiboProductionCapacity>());

  function startEditing(row: PiboProductionCapacity) {
    snapshots.current.set(row.id, { ...row });
    setEditingRows((current) => new Set(current).add(row.id));
  }

  function stopEditing(rowId: string) {
    setEditingRows((current) => {
      const next = new Set(current);
      next.delete(rowId);
      return next;
    });
    snapshots.current.delete(rowId);
  }

  function undoEditing(rowId: string) {
    const snapshot = snapshots.current.get(rowId);
    if (snapshot) onReplace(snapshot);
    stopEditing(rowId);
  }

  function addRow() {
    const rowId = onAdd();
    setEditingRows((current) => new Set(current).add(rowId));
  }

  return (
    <TableSection
      title={title}
      action={<AddRowButton onClick={addRow} />}
    >
      <div className="m-3 overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#334155]">
        <table className="w-full min-w-[780px] border-separate border-spacing-0">
          <thead>
            <tr>
              {["Plant Name", "Product Name", "Quantity", "UOM", "Actions"].map((heading) => (
                <th key={heading} className={`${HEAD_CELL_CLASS} ${heading === "Actions" ? "w-[118px]" : ""}`}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="bg-[#FBFCFB] px-4 py-8 text-center dark:bg-[#1E293B]"><p className="text-[11px] font-medium text-[#667085] dark:text-[#94A3B8]">No rows added yet.</p><p className="mt-1 text-[9px] text-[#98A2B3]">Use Add Row to enter plant capacity details.</p></td></tr>
            ) : rows.map((row) => (
              <tr key={row.id} className="transition hover:bg-[#FAFCFB] dark:hover:bg-[#1E293B]">
                {editingRows.has(row.id) ? <>
                <td className={`${BODY_CELL_CLASS} min-w-[180px]`}>
                  <select aria-label={`${title} plant name`} value={row.plantName} onChange={(event) => onChange(row.id, "plantName", event.target.value)} className={SELECT_CLASS}>
                    <PlantOptions plantNames={plantNames} />
                  </select>
                </td>
                <td className={`${BODY_CELL_CLASS} min-w-[220px]`}><CompactInput label={`${title} product name`} value={row.productName} onChange={(value) => onChange(row.id, "productName", value)} /></td>
                <td className={`${BODY_CELL_CLASS} min-w-[150px]`}><CompactInput label={`${title} quantity`} value={row.quantity} onChange={(value) => onChange(row.id, "quantity", value)} /></td>
                <td className={`${BODY_CELL_CLASS} min-w-[150px]`}>
                  <CompactSelect label={`${title} unit of measure`} value={row.uom} options={PIBO_UOM_OPTIONS} onChange={(value) => onChange(row.id, "uom", value)} />
                </td>
                </> : <>
                  <td className={BODY_CELL_CLASS}><DetailText className="font-semibold text-[#344054] dark:text-[#E2E8F0]">{row.plantName}</DetailText></td>
                  <td className={BODY_CELL_CLASS}><DetailText>{row.productName}</DetailText></td>
                  <td className={BODY_CELL_CLASS}><DetailText>{row.quantity}</DetailText></td>
                  <td className={BODY_CELL_CLASS}><DetailText>{row.uom}</DetailText></td>
                </>}
                <td className={`${BODY_CELL_CLASS} min-w-[118px]`}><div className="flex items-center gap-1.5"><RowActionButton label={editingRows.has(row.id) ? "Finish editing row" : "Edit row"} icon={editingRows.has(row.id) ? "check-circle" : "edit"} tone="green" onClick={() => editingRows.has(row.id) ? stopEditing(row.id) : startEditing(row)} /><RowActionButton label="Undo row changes" icon="undo" tone="neutral" disabled={!editingRows.has(row.id)} onClick={() => undoEditing(row.id)} /><RowActionButton label={`Delete ${title} row`} icon="trash" tone="danger" onClick={() => onRemove(row.id)} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TableSection>
  );
}

type PlantDetail = PiboCtePlantDetail | PiboCtoPlantDetail;

function DetailText({ children, className = "" }: { children?: string; className?: string }) {
  return <span className={`block whitespace-normal leading-5 text-[#475467] dark:text-[#CBD5E1] ${className}`}>{children?.trim() || "—"}</span>;
}

function ContactSummary({ contact }: { contact: PiboContactDetails }) {
  return (
    <div className="min-w-[170px] space-y-0.5 leading-5">
      <DetailText className="font-semibold text-[#344054] dark:text-[#E2E8F0]">{contact.name}</DetailText>
      {contact.designation && <DetailText className="text-[10px] text-[#667085] dark:text-[#94A3B8]">{contact.designation}</DetailText>}
      <DetailText className="text-[10px]">{contact.phone}</DetailText>
      <DetailText className="break-all text-[10px] text-[#667085] dark:text-[#94A3B8]">{contact.email}</DetailText>
    </div>
  );
}

function RowActionButton({ label, icon, tone, disabled, onClick }: { label: string; icon: "edit" | "undo" | "trash" | "check-circle"; tone: "green" | "neutral" | "danger"; disabled?: boolean; onClick: () => void }) {
  const toneClass = tone === "green"
    ? "bg-[#818CF8] text-white hover:bg-[#818CF8]"
    : tone === "danger"
      ? "bg-[#FFF1F0] text-[#D92D20] hover:bg-[#FEE4E2] dark:bg-[#3B2925] dark:text-[#F2A7A0]"
      : "bg-[#F2F4F7] text-[#667085] hover:bg-[#E4E7EC] dark:bg-[#1E293B] dark:text-[#CBD5E1]";
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className={`kj-focus-ring flex h-7 w-7 items-center justify-center rounded-md transition ${toneClass} disabled:cursor-not-allowed disabled:opacity-40`}>
      <Icon name={icon} className="h-3.5 w-3.5" />
    </button>
  );
}

function PlantLocationTable({
  title,
  kind,
  rows,
  registrationId,
  uploadingKeys,
  onChange,
  onReplace,
  onRemove,
  onUpload,
}: {
  title: string;
  kind: "cte" | "cto";
  rows: PlantDetail[];
  registrationId: string;
  uploadingKeys: Record<string, boolean>;
  onChange: (id: string, field: string, value: string | PiboContactDetails) => void;
  onReplace: (row: PlantDetail) => void;
  onRemove: (index: number) => void;
  onUpload: (documentKey: string, file: File) => Promise<{ fileId: string; fileName: string }>;
}) {
  const headings = kind === "cte"
    ? ["Plant Name", "Consent No.", "Category", "Issue Date", "Valid Upto", "Plant Location", "Plant Address", "Factory Head", "Contact Person", "Document"]
    : ["CTO/CCA Type", "Plant Name", "Industry Type", "Category", "Consent Order No.", "Date of Issue", "Valid Upto", "Plant Location", "Plant Address", "Factory Head", "Contact Person", "Document"];
  const allHeadings = [...headings, "Actions"];
  const [editingRows, setEditingRows] = useState<Set<string>>(() => new Set());
  const snapshots = useRef(new Map<string, PlantDetail>());

  function setField(row: PiboCtePlantDetail | PiboCtoPlantDetail, field: string, nextValue: string) {
    onChange(row.id, field, nextValue);
  }

  function setContact(row: PiboCtePlantDetail | PiboCtoPlantDetail, key: "factoryHead" | "contactPerson", nextValue: PiboContactDetails) {
    onChange(row.id, key, nextValue);
  }

  function startEditing(row: PlantDetail) {
    snapshots.current.set(row.id, {
      ...row,
      factoryHead: { ...row.factoryHead },
      contactPerson: { ...row.contactPerson },
    });
    setEditingRows((current) => new Set(current).add(row.id));
  }

  function stopEditing(rowId: string) {
    setEditingRows((current) => {
      const next = new Set(current);
      next.delete(rowId);
      return next;
    });
    snapshots.current.delete(rowId);
  }

  function undoEditing(rowId: string) {
    const snapshot = snapshots.current.get(rowId);
    if (snapshot) onReplace(snapshot);
    stopEditing(rowId);
  }

  function removeRow(index: number) {
    if (window.confirm("Remove this plant row from both CTE and CTO/CCA details?")) onRemove(index);
  }

  return (
    <TableSection title={title}>
      <div className="m-3 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white shadow-[0_2px_6px_rgba(23,43,36,0.04)] dark:border-[#334155] dark:bg-[#171c2c]">
        <table className="w-full min-w-[1580px] border-separate border-spacing-0">
          <thead>
            <tr>{allHeadings.map((heading) => <th key={heading} className={`${HEAD_CELL_CLASS} ${heading === "Actions" ? "sticky right-0 z-10 min-w-[116px] bg-[#F8FAF9] shadow-[-4px_0_8px_rgba(23,43,36,0.03)] dark:bg-[#1E293B]" : ""}`}>{heading}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const documentKey = `${kind}-${row.id}`;
              const editing = editingRows.has(row.id);
              return (
                <tr key={row.id} className="transition hover:bg-[#FAFCFB] dark:hover:bg-[#1E293B]">
                  {editing ? <>
                  {kind === "cto" && (
                    <td className={`${BODY_CELL_CLASS} min-w-[130px]`}>
                      <CompactSelect
                        label={`CTO/CCA type for plant ${index + 1}`}
                        value={(row as PiboCtoPlantDetail).consentType}
                        options={PIBO_CTO_CCA_TYPES}
                        onChange={(value) => setField(row, "consentType", value)}
                      />
                    </td>
                  )}
                  <td className={`${BODY_CELL_CLASS} min-w-[130px]`}>
                    <CompactInput label={`${title} plant ${index + 1} name`} value={row.plantName} onChange={(value) => setField(row, "plantName", value)} />
                  </td>
                  {kind === "cte" ? (
                    <td className={`${BODY_CELL_CLASS} min-w-[140px]`}>
                      <CompactInput label={`CTE consent number for plant ${index + 1}`} value={(row as PiboCtePlantDetail).consentNumber} onChange={(value) => setField(row, "consentNumber", value)} />
                    </td>
                  ) : (
                    <>
                      <td className={`${BODY_CELL_CLASS} min-w-[130px]`}>
                        <CompactSelect label={`Industry type for plant ${index + 1}`} value={(row as PiboCtoPlantDetail).industryType} options={PIBO_INDUSTRY_TYPES} onChange={(value) => setField(row, "industryType", value)} />
                      </td>
                    </>
                  )}
                  <td className={`${BODY_CELL_CLASS} min-w-[110px]`}>
                    <CompactSelect label={`Consent category for plant ${index + 1}`} value={row.category} options={PIBO_CONSENT_CATEGORIES} onChange={(value) => setField(row, "category", value)} />
                  </td>
                  {kind === "cto" && (
                    <td className={`${BODY_CELL_CLASS} min-w-[150px]`}>
                      <CompactInput label={`CTO consent order number for plant ${index + 1}`} value={(row as PiboCtoPlantDetail).consentOrderNumber} onChange={(value) => setField(row, "consentOrderNumber", value)} />
                    </td>
                  )}
                  <td className={`${BODY_CELL_CLASS} min-w-[135px]`}>
                    <CompactInput label={`Consent issue date for plant ${index + 1}`} type="date" value={row.issueDate} onChange={(value) => setField(row, "issueDate", value)} />
                  </td>
                  <td className={`${BODY_CELL_CLASS} min-w-[135px]`}>
                    <CompactInput label={`Consent valid up to for plant ${index + 1}`} type="date" value={row.validUpto} onChange={(value) => setField(row, "validUpto", value)} />
                  </td>
                  <td className={`${BODY_CELL_CLASS} min-w-[120px]`}>
                    <CompactInput label={`Plant ${index + 1} location`} value={row.plantLocation} onChange={(value) => setField(row, "plantLocation", value)} />
                  </td>
                  <td className={`${BODY_CELL_CLASS} min-w-[200px]`}>
                    <CompactInput label={`Plant ${index + 1} address`} value={row.plantAddress} onChange={(value) => setField(row, "plantAddress", value)} />
                  </td>
                  <td className={`${BODY_CELL_CLASS} min-w-[220px]`}>
                    <ContactCell
                      label={`Factory head for plant ${index + 1}`}
                      value={row.factoryHead}
                      includeDesignation
                      onChange={(value) => setContact(row, "factoryHead", value)}
                    />
                  </td>
                  <td className={`${BODY_CELL_CLASS} min-w-[210px]`}>
                    <ContactCell
                      label={`Contact person for plant ${index + 1}`}
                      value={row.contactPerson}
                      onChange={(value) => setContact(row, "contactPerson", value)}
                    />
                  </td>
                  <td className={`${BODY_CELL_CLASS} min-w-[190px]`}>
                    <DocumentFileControl
                      documentKey={documentKey}
                      registrationId={registrationId}
                      fileId={row.fileId}
                      fileName={row.fileName}
                      uploading={Boolean(uploadingKeys[documentKey])}
                      onUpload={onUpload}
                    />
                  </td>
                  </> : <>
                    {kind === "cto" && <td className={`${BODY_CELL_CLASS} min-w-[120px]`}><DetailText>{(row as PiboCtoPlantDetail).consentType}</DetailText></td>}
                    <td className={`${BODY_CELL_CLASS} min-w-[120px]`}><DetailText className="font-semibold text-[#344054] dark:text-[#E2E8F0]">{row.plantName}</DetailText></td>
                    {kind === "cte" ? <td className={`${BODY_CELL_CLASS} min-w-[130px]`}><DetailText>{(row as PiboCtePlantDetail).consentNumber}</DetailText></td> : <td className={`${BODY_CELL_CLASS} min-w-[110px]`}><DetailText>{(row as PiboCtoPlantDetail).industryType}</DetailText></td>}
                    <td className={`${BODY_CELL_CLASS} min-w-[90px]`}><DetailText>{row.category}</DetailText></td>
                    {kind === "cto" && <td className={`${BODY_CELL_CLASS} min-w-[140px]`}><DetailText>{(row as PiboCtoPlantDetail).consentOrderNumber}</DetailText></td>}
                    <td className={`${BODY_CELL_CLASS} min-w-[115px]`}><DetailText>{row.issueDate}</DetailText></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[115px]`}><DetailText>{row.validUpto}</DetailText></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[110px]`}><DetailText>{row.plantLocation}</DetailText></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[200px] max-w-[240px]`}><DetailText>{row.plantAddress}</DetailText></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[185px]`}><ContactSummary contact={row.factoryHead} /></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[185px]`}><ContactSummary contact={row.contactPerson} /></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[190px]`}>
                      {row.fileId ? <div className="space-y-1.5"><span className="inline-flex max-w-[175px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[9px] font-semibold text-[#4F46E5] dark:bg-[#1E293B] dark:text-[#C7D2FE]"><Icon name="check-circle" className="h-3 w-3 shrink-0" /><span className="truncate" title={row.fileName}>{row.fileName || "Document uploaded"}</span></span><a href={`/api/pibo-registrations/${registrationId}/files/${documentKey}?fileId=${row.fileId}`} target="_blank" rel="noreferrer" className="block text-[10px] font-semibold text-[#4F46E5] hover:underline">View document</a></div> : <span className="text-[10px] text-[#98A2B3]">No document uploaded</span>}
                    </td>
                  </>}
                  <td className={`${BODY_CELL_CLASS} sticky right-0 min-w-[116px] bg-white shadow-[-4px_0_8px_rgba(23,43,36,0.03)] dark:bg-[#171c2c]`}>
                    <div className="flex items-center gap-1.5">
                      <RowActionButton label={editing ? "Finish editing row" : "Edit row"} icon={editing ? "check-circle" : "edit"} tone="green" onClick={() => editing ? stopEditing(row.id) : startEditing(row)} />
                      <RowActionButton label="Undo row changes" icon="undo" tone="neutral" disabled={!editing} onClick={() => undoEditing(row.id)} />
                      <RowActionButton label="Delete plant row" icon="trash" tone="danger" disabled={rows.length <= 1} onClick={() => removeRow(index)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-[#F1F5F9] px-3 py-2 text-[9px] text-[#667085] dark:border-[#334155] dark:text-[#94A3B8]">
        {rows.length} row{rows.length === 1 ? "" : "s"} linked to the plant location count.
      </p>
    </TableSection>
  );
}

type RegulationDetail = PiboWaterRegulation | PiboAirRegulation | PiboHazardousWasteRegulation;

function RegulationRows({
  title,
  kind,
  rows,
  plantNames,
  onAdd,
  onRemove,
  onChange,
  onReplace,
}: {
  title: string;
  kind: "water" | "air" | "hazardous";
  rows: RegulationDetail[];
  plantNames: string[];
  onAdd: () => string;
  onRemove: (id: string) => void;
  onChange: (id: string, field: string, value: string) => void;
  onReplace: (row: RegulationDetail) => void;
}) {
  const headings = kind === "water"
    ? ["Sr No.", "Plant Name", "Description (Water Consumption / Waste)", "Permitted Quantity", "UOM", "Actions"]
    : kind === "air"
      ? ["Sr No.", "Plant Name", "Parameters", "Permissible Annual / Daily Limit", "UOM", "Actions"]
      : ["Sr No.", "Plant Name", "Name of Hazardous Waste", "Facility & Mode of Disposal", "Quantity MT/YR", "UOM", "Actions"];
  const [editingRows, setEditingRows] = useState<Set<string>>(() => new Set());
  const snapshots = useRef(new Map<string, RegulationDetail>());

  function startEditing(row: RegulationDetail) {
    snapshots.current.set(row.id, { ...row });
    setEditingRows((current) => new Set(current).add(row.id));
  }

  function stopEditing(rowId: string) {
    setEditingRows((current) => {
      const next = new Set(current);
      next.delete(rowId);
      return next;
    });
    snapshots.current.delete(rowId);
  }

  function undoEditing(rowId: string) {
    const snapshot = snapshots.current.get(rowId);
    if (snapshot) onReplace(snapshot);
    stopEditing(rowId);
  }

  function addRow() {
    const rowId = onAdd();
    setEditingRows((current) => new Set(current).add(rowId));
  }

  return (
    <TableSection
      title={title}
      action={<AddRowButton onClick={addRow} />}
    >
      <div className="m-3 overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-[#334155]">
        <table className="w-full min-w-[900px] border-separate border-spacing-0">
          <thead>
            <tr>{headings.map((heading) => <th key={heading} className={HEAD_CELL_CLASS}>{heading}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="bg-white transition hover:bg-[#FAFCFB] dark:bg-[#171c2c] dark:hover:bg-[#1E293B]">
                <td className={BODY_CELL_CLASS}>{index + 1}</td>
                {editingRows.has(row.id) ? <>
                <td className={`${BODY_CELL_CLASS} min-w-[160px]`}>
                  <select aria-label={`${title} plant name`} value={row.plantName} onChange={(event) => onChange(row.id, "plantName", event.target.value)} className={SELECT_CLASS}>
                    <PlantOptions plantNames={plantNames} />
                  </select>
                </td>
                {kind === "water" ? (
                  <>
                    <td className={`${BODY_CELL_CLASS} min-w-[260px]`}><CompactInput label="Water regulation description" value={(row as PiboWaterRegulation).description} onChange={(value) => onChange(row.id, "description", value)} /></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[170px]`}><CompactInput label="Permitted quantity" value={(row as PiboWaterRegulation).permittedQuantity} onChange={(value) => onChange(row.id, "permittedQuantity", value)} /></td>
                  </>
                ) : kind === "air" ? (
                  <>
                    <td className={`${BODY_CELL_CLASS} min-w-[240px]`}><CompactInput label="Air parameters" value={(row as PiboAirRegulation).parameters} onChange={(value) => onChange(row.id, "parameters", value)} /></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[220px]`}><CompactInput label="Permissible annual or daily limit" value={(row as PiboAirRegulation).permissibleLimit} onChange={(value) => onChange(row.id, "permissibleLimit", value)} /></td>
                  </>
                ) : (
                  <>
                    <td className={`${BODY_CELL_CLASS} min-w-[220px]`}><CompactInput label="Hazardous waste name" value={(row as PiboHazardousWasteRegulation).wasteName} onChange={(value) => onChange(row.id, "wasteName", value)} /></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[240px]`}><CompactInput label="Disposal facility and mode" value={(row as PiboHazardousWasteRegulation).disposalFacility} onChange={(value) => onChange(row.id, "disposalFacility", value)} /></td>
                    <td className={`${BODY_CELL_CLASS} min-w-[150px]`}><CompactInput label="Hazardous waste quantity" value={(row as PiboHazardousWasteRegulation).quantity} onChange={(value) => onChange(row.id, "quantity", value)} /></td>
                  </>
                )}
                <td className={`${BODY_CELL_CLASS} min-w-[130px]`}>
                  <CompactSelect label={`${title} unit`} value={row.uom} options={PIBO_UOM_OPTIONS} onChange={(value) => onChange(row.id, "uom", value)} />
                </td>
                </> : <>
                  <td className={BODY_CELL_CLASS}><DetailText className="font-semibold text-[#344054] dark:text-[#E2E8F0]">{row.plantName}</DetailText></td>
                  {kind === "water" ? <><td className={BODY_CELL_CLASS}><DetailText>{(row as PiboWaterRegulation).description}</DetailText></td><td className={BODY_CELL_CLASS}><DetailText>{(row as PiboWaterRegulation).permittedQuantity}</DetailText></td></> : kind === "air" ? <><td className={BODY_CELL_CLASS}><DetailText>{(row as PiboAirRegulation).parameters}</DetailText></td><td className={BODY_CELL_CLASS}><DetailText>{(row as PiboAirRegulation).permissibleLimit}</DetailText></td></> : <><td className={BODY_CELL_CLASS}><DetailText>{(row as PiboHazardousWasteRegulation).wasteName}</DetailText></td><td className={BODY_CELL_CLASS}><DetailText>{(row as PiboHazardousWasteRegulation).disposalFacility}</DetailText></td><td className={BODY_CELL_CLASS}><DetailText>{(row as PiboHazardousWasteRegulation).quantity}</DetailText></td></>}
                  <td className={BODY_CELL_CLASS}><DetailText>{row.uom}</DetailText></td>
                </>}
                <td className={`${BODY_CELL_CLASS} min-w-[118px]`}><div className="flex items-center gap-1.5"><RowActionButton label={editingRows.has(row.id) ? "Finish editing row" : "Edit row"} icon={editingRows.has(row.id) ? "check-circle" : "edit"} tone="green" onClick={() => editingRows.has(row.id) ? stopEditing(row.id) : startEditing(row)} /><RowActionButton label="Undo row changes" icon="undo" tone="neutral" disabled={!editingRows.has(row.id)} onClick={() => undoEditing(row.id)} /><RowActionButton label={`Delete ${title} row ${index + 1}`} icon="trash" tone="danger" onClick={() => onRemove(row.id)} /></div></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={headings.length} className="bg-[#FBFCFB] px-4 py-8 text-center dark:bg-[#1E293B]"><p className="text-[11px] font-medium text-[#667085] dark:text-[#94A3B8]">No rows added yet.</p><p className="mt-1 text-[9px] text-[#98A2B3]">Use Add Row to enter {title.toLowerCase()} regulation details.</p></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </TableSection>
  );
}

export default function PiboConsentsStep({
  value,
  registrationId,
  onChange,
  onUpload,
  onSubmit,
  onPrevious,
  saving,
  submitted,
}: {
  value: PiboConsentData;
  registrationId: string;
  onChange: (value: PiboConsentData) => void;
  onUpload: (documentKey: string, file: File) => Promise<{ fileId: string; fileName: string }>;
  onSubmit: (event: FormEvent<HTMLFormElement>, submitClient: boolean) => void;
  onPrevious: () => void;
  saving: boolean;
  submitted: boolean;
}) {
  const [uploadingKeys, setUploadingKeys] = useState<Record<string, boolean>>({});
  const [additionalPlant, setAdditionalPlant] = useState("");
  const plantNames = value.cteDetails.map((row, index) => row.plantName.trim() || `Plant ${index + 1}`);
  const knownPlantNames = [...new Set([
    ...plantNames,
    ...value.cteProductionCapacity.map((row) => row.plantName),
    ...value.ctoProducts.map((row) => row.plantName),
    ...value.additionalPlantDetails.map((row) => row.plantName),
    ...value.waterRegulations.map((row) => row.plantName),
    ...value.airRegulations.map((row) => row.plantName),
    ...value.hazardousWasteRegulations.map((row) => row.plantName),
  ].filter(Boolean))];

  function resizePlantRows(nextCount: number) {
    const count = Math.min(100, Math.max(1, Math.trunc(nextCount)));
    const cteDetails = value.cteDetails.slice(0, count);
    const ctoDetails = value.ctoDetails.slice(0, count);
    while (cteDetails.length < count) cteDetails.push(createCtePlantDetail(cteDetails.length));
    while (ctoDetails.length < count) ctoDetails.push(createCtoPlantDetail(ctoDetails.length));
    onChange({ ...value, numberOfPlantLocations: count, cteDetails, ctoDetails });
  }

  function updateCte(id: string, field: string, fieldValue: string | PiboContactDetails) {
    onChange({
      ...value,
      cteDetails: value.cteDetails.map((row) =>
        row.id === id ? { ...row, [field]: fieldValue } : row,
      ),
    });
  }

  function updateCto(id: string, field: string, fieldValue: string | PiboContactDetails) {
    onChange({
      ...value,
      ctoDetails: value.ctoDetails.map((row) =>
        row.id === id ? { ...row, [field]: fieldValue } : row,
      ),
    });
  }

  function replaceCte(row: PlantDetail) {
    onChange({
      ...value,
      cteDetails: value.cteDetails.map((item) => item.id === row.id ? row as PiboCtePlantDetail : item),
    });
  }

  function replaceCto(row: PlantDetail) {
    onChange({
      ...value,
      ctoDetails: value.ctoDetails.map((item) => item.id === row.id ? row as PiboCtoPlantDetail : item),
    });
  }

  function removePlantRow(index: number) {
    if (value.cteDetails.length <= 1 || value.ctoDetails.length <= 1) return;
    onChange({
      ...value,
      numberOfPlantLocations: Math.max(1, value.numberOfPlantLocations - 1),
      cteDetails: value.cteDetails.filter((_, rowIndex) => rowIndex !== index),
      ctoDetails: value.ctoDetails.filter((_, rowIndex) => rowIndex !== index),
    });
  }

  function updateCapacity(
    list: "cteProductionCapacity" | "ctoProducts",
    id: string,
    field: keyof PiboProductionCapacity,
    fieldValue: string,
  ) {
    onChange({
      ...value,
      [list]: value[list].map((row) => row.id === id ? { ...row, [field]: fieldValue } : row),
    });
  }

  async function uploadConsentFile(documentKey: string, file: File) {
    setUploadingKeys((current) => ({ ...current, [documentKey]: true }));
    try {
      const uploaded = await onUpload(documentKey, file);
      if (documentKey.startsWith("cte-")) {
        const rowId = documentKey.slice(4);
        onChange({
          ...value,
          cteDetails: value.cteDetails.map((row) =>
            row.id === rowId ? { ...row, fileId: uploaded.fileId, fileName: uploaded.fileName } : row,
          ),
        });
      } else {
        const rowId = documentKey.slice(4);
        onChange({
          ...value,
          ctoDetails: value.ctoDetails.map((row) =>
            row.id === rowId ? { ...row, fileId: uploaded.fileId, fileName: uploaded.fileName } : row,
          ),
        });
      }
      return uploaded;
    } finally {
      setUploadingKeys((current) => ({ ...current, [documentKey]: false }));
    }
  }

  function updateRegulationRow<T extends { id: string }>(
    key: "waterRegulations" | "airRegulations" | "hazardousWasteRegulations",
    rows: T[],
    id: string,
    field: keyof T,
    fieldValue: string,
  ) {
    onChange({
      ...value,
      [key]: rows.map((row) => row.id === id ? { ...row, [field]: fieldValue } : row),
    });
  }

  return (
    <form
      onSubmit={(event) => {
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        onSubmit(event, submitter?.value === "submit");
      }}
      className="space-y-3"
    >
      <section className={`${SECTION_CLASS} p-3`}>
        <label className="block max-w-52 text-[10px] font-medium text-[#475467] dark:text-[#CBD5E1]">
          Number of Plant Locations
          <input
            aria-label="Number of Plant Locations"
            type="number"
            min={1}
            max={100}
            step={1}
            value={value.numberOfPlantLocations}
            onChange={(event) => resizePlantRows(Number(event.target.value) || 1)}
            className={`${INPUT_CLASS} mt-1.5 max-w-24`}
          />
        </label>
        <p className="mt-2 text-[9px] text-[#667085] dark:text-[#94A3B8]">
          CTE Details and CTO/CCA Details each show one row per plant location.
        </p>
      </section>

      <PlantLocationTable
        title="CTE Details"
        kind="cte"
        rows={value.cteDetails}
        registrationId={registrationId}
        uploadingKeys={uploadingKeys}
        onChange={updateCte}
        onReplace={replaceCte}
        onRemove={removePlantRow}
        onUpload={uploadConsentFile}
      />

      <CapacityTable
        title="CTE Production Capacity"
        rows={value.cteProductionCapacity}
        plantNames={knownPlantNames}
        onChange={(id, field, nextValue) => updateCapacity("cteProductionCapacity", id, field, nextValue)}
        onAdd={() => {
          const row = newCapacity();
          onChange({ ...value, cteProductionCapacity: [...value.cteProductionCapacity, row] });
          return row.id;
        }}
        onRemove={(id) => onChange({ ...value, cteProductionCapacity: value.cteProductionCapacity.filter((row) => row.id !== id) })}
        onReplace={(row) => onChange({ ...value, cteProductionCapacity: value.cteProductionCapacity.map((item) => item.id === row.id ? row : item) })}
      />

      <PlantLocationTable
        title="CTO/CCA Details"
        kind="cto"
        rows={value.ctoDetails}
        registrationId={registrationId}
        uploadingKeys={uploadingKeys}
        onChange={updateCto}
        onReplace={replaceCto}
        onRemove={removePlantRow}
        onUpload={uploadConsentFile}
      />

      <CapacityTable
        title="CTO/CCA Products"
        rows={value.ctoProducts}
        plantNames={knownPlantNames}
        onChange={(id, field, nextValue) => updateCapacity("ctoProducts", id, field, nextValue)}
        onAdd={() => {
          const row = newCapacity();
          onChange({ ...value, ctoProducts: [...value.ctoProducts, row] });
          return row.id;
        }}
        onRemove={(id) => onChange({ ...value, ctoProducts: value.ctoProducts.filter((row) => row.id !== id) })}
        onReplace={(row) => onChange({ ...value, ctoProducts: value.ctoProducts.map((item) => item.id === row.id ? row : item) })}
      />

      <TableSection
        title="CTO/CCA Additional Details"
        action={
          <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
            <select
              aria-label="Select plant for additional details"
              className={`${SELECT_CLASS} w-40 max-w-full`}
              value={additionalPlant}
              onChange={(event) => setAdditionalPlant(event.target.value)}
            >
              <PlantOptions plantNames={knownPlantNames} />
            </select>
            <AddRowButton
              onClick={() => {
                onChange({
                  ...value,
                  additionalPlantDetails: [
                    ...value.additionalPlantDetails,
                    {
                      id: crypto.randomUUID(),
                      plantName: additionalPlant,
                      totalCapitalInvestment: "",
                      waterSource: "",
                      cgwaNocRequirement: "Not Applicable",
                    },
                  ],
                });
                setAdditionalPlant("");
              }}
            />
          </div>
        }
      >
        <div className="space-y-2 p-3">
          {value.additionalPlantDetails.length === 0 && (
            <div className="rounded-lg bg-[#FBFCFB] px-4 py-7 text-center dark:bg-[#1E293B]"><p className="text-[11px] font-medium text-[#667085] dark:text-[#94A3B8]">No additional details added.</p><p className="mt-1 text-[9px] text-[#98A2B3]">Select a plant and use Add Row to enter investment and water details.</p></div>
          )}
          {value.additionalPlantDetails.map((row) => (
            <div key={row.id} className="rounded-md bg-[#F6F8F7] p-2.5 dark:bg-[#1E293B]">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-semibold text-[#344054] dark:text-[#E2E8F0]">Plant Name: {row.plantName || "Select a plant"}</p>
                <RemoveRowButton
                  label="Remove additional plant details"
                  onClick={() => onChange({
                    ...value,
                    additionalPlantDetails: value.additionalPlantDetails.filter((item) => item.id !== row.id),
                  })}
                />
              </div>
              <div className="grid gap-2 md:grid-cols-3">
                <CompactInput label="Total capital investment in lakhs" value={row.totalCapitalInvestment} onChange={(next) => onChange({ ...value, additionalPlantDetails: value.additionalPlantDetails.map((item) => item.id === row.id ? { ...item, totalCapitalInvestment: next } : item) })} placeholder="Total Capital Investment in Lakhs" />
                <label className="block text-[9px] font-medium text-[#475467] dark:text-[#CBD5E1]">
                  Usage of Ground / Bore Well Water
                  <select aria-label="Usage of ground or bore well water" value={row.waterSource} onChange={(event) => onChange({ ...value, additionalPlantDetails: value.additionalPlantDetails.map((item) => item.id === row.id ? { ...item, waterSource: event.target.value } : item) })} className={`${SELECT_CLASS} mt-1`}>
                    <option value="">Select</option>
                    {PIBO_WATER_SOURCES.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <label className="block text-[9px] font-medium text-[#475467] dark:text-[#CBD5E1]">
                  CGWA NOC Requirement
                  <select aria-label="CGWA NOC requirement" value={row.cgwaNocRequirement} onChange={(event) => onChange({ ...value, additionalPlantDetails: value.additionalPlantDetails.map((item) => item.id === row.id ? { ...item, cgwaNocRequirement: event.target.value } : item) })} className={`${SELECT_CLASS} mt-1`}>
                    <option value="">Select</option>
                    {PIBO_CGWA_REQUIREMENTS.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
              </div>
            </div>
          ))}
        </div>
      </TableSection>

      <TableSection title="Regulations Covered Under CTO">
        <div className="flex flex-wrap gap-2 p-3">
          {PIBO_CTO_REGULATIONS.map((regulation) => {
            const checked = value.regulationsCovered.includes(regulation);
            return (
              <label key={regulation} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-[10px] transition ${
                checked
                  ? "border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] dark:border-[#4338CA] dark:bg-[#1E293B] dark:text-[#C7D2FE]"
                  : "border-[#D0D5DD] bg-white text-[#475467] dark:border-[#334155] dark:bg-[#171c2c] dark:text-[#CBD5E1]"
              }`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onChange({
                    ...value,
                    regulationsCovered: checked
                      ? value.regulationsCovered.filter((item) => item !== regulation)
                      : [...value.regulationsCovered, regulation],
                  })}
                  className="accent-[#818CF8]"
                />
                {regulation}
              </label>
            );
          })}
        </div>
      </TableSection>

      {value.regulationsCovered.includes("Water") && (
        <RegulationRows
          title="Water"
          kind="water"
          rows={value.waterRegulations}
          plantNames={knownPlantNames}
          onAdd={() => {
            const row = newWaterRegulation();
            onChange({ ...value, waterRegulations: [...value.waterRegulations, row] });
            return row.id;
          }}
          onRemove={(id) => onChange({ ...value, waterRegulations: value.waterRegulations.filter((row) => row.id !== id) })}
          onChange={(id, field, nextValue) => updateRegulationRow("waterRegulations", value.waterRegulations, id, field as keyof PiboWaterRegulation, nextValue)}
          onReplace={(row) => onChange({ ...value, waterRegulations: value.waterRegulations.map((item) => item.id === row.id ? row as PiboWaterRegulation : item) })}
        />
      )}
      {value.regulationsCovered.includes("Air") && (
        <RegulationRows
          title="Air"
          kind="air"
          rows={value.airRegulations}
          plantNames={knownPlantNames}
          onAdd={() => {
            const row = newAirRegulation();
            onChange({ ...value, airRegulations: [...value.airRegulations, row] });
            return row.id;
          }}
          onRemove={(id) => onChange({ ...value, airRegulations: value.airRegulations.filter((row) => row.id !== id) })}
          onChange={(id, field, nextValue) => updateRegulationRow("airRegulations", value.airRegulations, id, field as keyof PiboAirRegulation, nextValue)}
          onReplace={(row) => onChange({ ...value, airRegulations: value.airRegulations.map((item) => item.id === row.id ? row as PiboAirRegulation : item) })}
        />
      )}
      {value.regulationsCovered.includes("Hazardous Waste") && (
        <RegulationRows
          title="Hazardous Waste"
          kind="hazardous"
          rows={value.hazardousWasteRegulations}
          plantNames={knownPlantNames}
          onAdd={() => {
            const row = newHazardousWasteRegulation();
            onChange({ ...value, hazardousWasteRegulations: [...value.hazardousWasteRegulations, row] });
            return row.id;
          }}
          onRemove={(id) => onChange({ ...value, hazardousWasteRegulations: value.hazardousWasteRegulations.filter((row) => row.id !== id) })}
          onChange={(id, field, nextValue) => updateRegulationRow("hazardousWasteRegulations", value.hazardousWasteRegulations, id, field as keyof PiboHazardousWasteRegulation, nextValue)}
          onReplace={(row) => onChange({ ...value, hazardousWasteRegulations: value.hazardousWasteRegulations.map((item) => item.id === row.id ? row as PiboHazardousWasteRegulation : item) })}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3 dark:border-[#334155]">
        <button
          type="button"
          onClick={onPrevious}
          className="kj-focus-ring rounded-md bg-[#F1F5F9] px-4 py-2 text-[10px] font-medium text-[#475467] hover:bg-[#EEF2FF] dark:bg-[#171c2c] dark:text-[#CBD5E1]"
        >
          Previous
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            value="save"
            disabled={saving || Object.values(uploadingKeys).some(Boolean)}
            className="kj-focus-ring rounded-md bg-[#F1F5F9] px-4 py-2 text-[10px] font-semibold text-[#344054] hover:bg-[#EEF2FF] disabled:opacity-50 dark:bg-[#171c2c] dark:text-[#E2E8F0]"
          >
            Save CTE & CTO/CCA Details
          </button>
          {submitted ? (
            <Link
              href={`/dashboard/plastic-waste/audit/${encodeURIComponent(registrationId)}`}
              className="kj-focus-ring inline-flex items-center gap-1.5 rounded-md bg-[#4f46e5] px-4 py-2 text-[10px] font-semibold text-white transition hover:bg-[#4338CA]"
            >
              <Icon name="check-circle" className="h-3.5 w-3.5" />
              View Submitted Client
            </Link>
          ) : (
            <button
              type="submit"
              value="submit"
              disabled={saving || Object.values(uploadingKeys).some(Boolean)}
              className="kj-focus-ring inline-flex items-center gap-1.5 rounded-md bg-[#818CF8] px-4 py-2 text-[10px] font-semibold text-white transition hover:bg-[#6366f1] disabled:cursor-wait disabled:opacity-60"
            >
              <Icon name="check-circle" className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Submit Client"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
