"use client";

import { useState, type FormEvent } from "react";
import Icon from "@/components/dashboard/Icon";
import {
  INDIAN_STATES_AND_TERRITORIES,
  PIBO_CERTIFICATE_TYPES,
  PIBO_FINANCIAL_YEARS,
  PIBO_MSME_ACTIVITIES,
  PIBO_MSME_STATUSES,
  type PiboAddressData,
  type PiboDocumentsData,
  type PiboOfficeAddress,
} from "@/config/pibo-registration";

const ADDRESS_INPUT_CLASS =
  "h-10 w-full rounded-md border border-[#D0D5DD] bg-white px-3 text-[13px] text-[#344054] shadow-sm outline-none transition placeholder:text-[#98A2B3] focus:border-[#E65B25] focus:ring-2 focus:ring-[#E65B25]/15 dark:border-[#3A4A42] dark:bg-[#192720] dark:text-[#E7EEE9] dark:placeholder:text-[#829188]";

const DOCUMENT_INPUT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-[#D0D5DD] bg-white px-2.5 text-xs text-[#344054] outline-none transition placeholder:text-[#98A2B3] focus:border-[#E65B25] focus:ring-2 focus:ring-[#E65B25]/15 dark:border-[#3A4A42] dark:bg-[#192720] dark:text-[#E7EEE9]";

function AddressInput({
  label,
  value,
  onChange,
  required = false,
  placeholder,
  pattern,
  maxLength,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  pattern?: string;
  maxLength?: number;
  children?: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-[#344054] dark:text-[#D0D9D4]">
        {label}
        {required && <span className="ml-1 text-[#E5483B]">*</span>}
      </span>
      {children ?? (
        <input
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          pattern={pattern}
          maxLength={maxLength}
          className={ADDRESS_INPUT_CLASS}
        />
      )}
    </label>
  );
}

function OfficeAddressFields({
  address,
  onChange,
}: {
  address: PiboOfficeAddress;
  onChange: (field: keyof PiboOfficeAddress, value: string) => void;
}) {
  return (
    <div className="space-y-3.5">
      <AddressInput
        label="Address Line 1"
        value={address.line1}
        onChange={(value) => onChange("line1", value)}
        placeholder="Enter registered address"
        required
      />
      <AddressInput
        label="Address Line 2"
        value={address.line2}
        onChange={(value) => onChange("line2", value)}
        placeholder="Building, area or industrial estate"
      />
      <AddressInput
        label="Address Line 3"
        value={address.line3}
        onChange={(value) => onChange("line3", value)}
        placeholder="Landmark"
      />
      <div className="grid gap-3.5 sm:grid-cols-3">
        <AddressInput
          label="State"
          value={address.state}
          onChange={(value) => onChange("state", value)}
          required
        >
          <select
            required
            value={address.state}
            onChange={(event) => onChange("state", event.target.value)}
            className={ADDRESS_INPUT_CLASS}
          >
            <option value="">Select State</option>
            {INDIAN_STATES_AND_TERRITORIES.map((state) => <option key={state}>{state}</option>)}
          </select>
        </AddressInput>
        <AddressInput
          label="City"
          value={address.city}
          onChange={(value) => onChange("city", value)}
          placeholder="Enter city"
          required
        />
        <AddressInput
          label="Postal Code"
          value={address.postalCode}
          onChange={(value) => onChange("postalCode", value.replace(/\D/g, "").slice(0, 6))}
          placeholder="6-digit PIN code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
      </div>
    </div>
  );
}

function AddressSection({
  title,
  children,
  trailing,
}: {
  title: string;
  children: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <section className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(23,43,36,0.05)] sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#EEF1EF] pb-2.5 dark:border-[#354A40]">
        <h2 className="text-sm font-semibold text-[#344054] dark:text-[#E1E8E4]">{title}</h2>
        {trailing}
      </div>
      {children}
    </section>
  );
}

export function PiboAddressStep({
  value,
  onChange,
  onSubmit,
  saving,
}: {
  value: PiboAddressData;
  onChange: (value: PiboAddressData) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
}) {
  const updateOffice = (office: "registered" | "communication", field: keyof PiboOfficeAddress, nextValue: string) => {
    onChange((() => {
      const nextOffice = { ...value[office], [field]: nextValue };
      return {
        ...value,
        [office]: nextOffice,
        ...(office === "registered" && value.sameAsRegistered ? { communication: nextOffice } : {}),
      };
    })());
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <AddressSection title="Registered Office Address">
        <OfficeAddressFields
          address={value.registered}
          onChange={(field, nextValue) => updateOffice("registered", field, nextValue)}
        />
      </AddressSection>

      <AddressSection
        title="Communication Office Address"
        trailing={
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#475467] dark:text-[#C4D0C9]">
            <input
              type="checkbox"
              checked={value.sameAsRegistered}
              onChange={(event) => {
                const sameAsRegistered = event.target.checked;
                onChange({
                  ...value,
                  sameAsRegistered,
                  ...(sameAsRegistered ? { communication: { ...value.registered } } : {}),
                });
              }}
              className="h-4 w-4 accent-[#276749]"
            />
            Same as Registered
          </label>
        }
      >
        {value.sameAsRegistered ? (
          <p className="rounded-lg bg-[#F5F7F8] px-4 py-3 text-sm text-[#667085] dark:bg-[#1D2B23] dark:text-[#AAB8B0]">
            Communication address will match the registered office address.
          </p>
        ) : (
          <OfficeAddressFields
            address={value.communication}
            onChange={(field, nextValue) => updateOffice("communication", field, nextValue)}
          />
        )}
      </AddressSection>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="kj-focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#276749] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1F553B] disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? "Saving address..." : "Save & Continue to Company Documents"}
          {!saving && <Icon name="arrow" className="h-4 w-4" />}
        </button>
      </div>
    </form>
  );
}

export function DocumentFileControl({
  documentKey,
  registrationId,
  fileId,
  fileName,
  uploading,
  onUpload,
}: {
  documentKey: string;
  registrationId: string;
  fileId: string;
  fileName?: string;
  uploading: boolean;
  onUpload: (documentKey: string, file: File) => Promise<{ fileId: string; fileName: string }>;
}) {
  const [error, setError] = useState("");

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      await onUpload(documentKey, file);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    }
  }

  const viewUrl = fileId
    ? `/api/pibo-registrations/${registrationId}/files/${documentKey}?fileId=${fileId}`
    : "";

  return (
    <div className="min-w-40">
      <label className={`inline-flex cursor-pointer items-center rounded-md bg-[#FFF4EB] px-3 py-2 text-[11px] font-semibold text-[#D9480F] transition hover:bg-[#FFE8D7] dark:bg-[#3A2B21] dark:text-[#F2A17B] ${uploading ? "pointer-events-none opacity-60" : ""}`}>
        {uploading ? "Uploading..." : "Choose file"}
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="sr-only"
          disabled={uploading || !registrationId}
          onChange={handleFileChange}
        />
      </label>
      <p className="mt-1 max-w-48 truncate text-[10px] text-[#98A2B3]" title={fileName}>
        {fileName || "PDF, JPG or PNG (max 10 MB)"}
      </p>
      {fileId && (
        <a
          href={viewUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#D9480F] hover:underline"
        >
          <Icon name="paper" className="h-3 w-3" />
          View Existing
        </a>
      )}
      {error && <p role="alert" className="mt-1 max-w-48 text-[10px] text-[#B42318]">{error}</p>}
    </div>
  );
}

export function PiboDocumentsStep({
  value,
  registrationId,
  onChange,
  onSubmit,
  onUpload,
  saving,
}: {
  value: PiboDocumentsData;
  registrationId: string;
  onChange: (value: PiboDocumentsData) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUpload: (documentKey: string, file: File) => Promise<{ fileId: string; fileName: string }>;
  saving: boolean;
}) {
  const [uploadingKeys, setUploadingKeys] = useState<Record<string, boolean>>({});

  async function uploadFile(documentKey: string, file: File) {
    setUploadingKeys((current) => ({ ...current, [documentKey]: true }));
    try {
      const uploaded = await onUpload(documentKey, file);
      if (documentKey.startsWith("msme-")) {
        const rowId = documentKey.slice("msme-".length);
        onChange({
          ...value,
          msmeDetails: value.msmeDetails.map((row) =>
            row.id === rowId ? { ...row, fileId: uploaded.fileId, fileName: uploaded.fileName } : row,
          ),
        });
      } else {
        onChange({
          ...value,
          certificates: value.certificates.map((certificate) =>
            certificate.type === documentKey
              ? { ...certificate, fileId: uploaded.fileId, fileName: uploaded.fileName }
              : certificate,
          ),
        });
      }
      return uploaded;
    } finally {
      setUploadingKeys((current) => ({ ...current, [documentKey]: false }));
    }
  }

  function updateCertificate(
    type: PiboDocumentsData["certificates"][number]["type"],
    field: "certificateNumber" | "date",
    fieldValue: string,
  ) {
    onChange({
      ...value,
      certificates: value.certificates.map((certificate) =>
        certificate.type === type ? { ...certificate, [field]: fieldValue } : certificate,
      ),
    });
  }

  function updateMsme(
    id: string,
    field: "year" | "status" | "majorActivity" | "udyamNumber" | "turnover",
    fieldValue: string,
  ) {
    onChange({
      ...value,
      msmeDetails: value.msmeDetails.map((row) =>
        row.id === id ? { ...row, [field]: fieldValue } : row,
      ),
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <section className="rounded-xl bg-white p-4 shadow-[0_1px_3px_rgba(23,43,36,0.05)] sm:p-6">
        <div className="mb-4 border-b border-[#EEF1EF] pb-2.5 dark:border-[#354A40]">
          <h2 className="text-sm font-semibold text-[#344054] dark:text-[#E1E8E4]">Company Documents</h2>
        </div>
        <div className="overflow-x-auto rounded-lg dark:border-[#354A40]">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead className="bg-[#F8F9FA] dark:bg-[#1D2B23]">
              <tr className="text-[9px] font-bold uppercase tracking-wide text-[#667085] dark:text-[#AAB8B0]">
                <th className="px-3 py-3">Document Type</th>
                <th className="px-3 py-3">Certificate Number</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Upload/View Document</th>
              </tr>
            </thead>
            <tbody>
              {PIBO_CERTIFICATE_TYPES.map((documentType) => {
                const document = value.certificates.find((item) => item.type === documentType.id);
                if (!document) return null;
                return (
                  <tr key={documentType.id} className="border-t border-[#F1F4F2] dark:border-[#354A40]">
                    <th scope="row" className="px-3 py-3 text-xs font-medium text-[#344054] dark:text-[#D0D9D4]">
                      {documentType.label}
                    </th>
                    <td className="px-3 py-2.5">
                      <input
                        aria-label={`${documentType.label} certificate number`}
                        value={document.certificateNumber}
                        onChange={(event) => updateCertificate(document.type, "certificateNumber", event.target.value)}
                        placeholder="Enter number"
                        className={DOCUMENT_INPUT_CLASS}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="date"
                        aria-label={`${documentType.label} date`}
                        value={document.date}
                        onChange={(event) => updateCertificate(document.type, "date", event.target.value)}
                        className={DOCUMENT_INPUT_CLASS}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <DocumentFileControl
                        documentKey={document.type}
                        registrationId={registrationId}
                        fileId={document.fileId}
                        fileName={document.fileName}
                        uploading={Boolean(uploadingKeys[document.type])}
                        onUpload={uploadFile}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl bg-white p-4 shadow-[0_1px_3px_rgba(23,43,36,0.05)] sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#EEF1EF] pb-2.5 dark:border-[#354A40]">
          <h2 className="text-sm font-semibold text-[#344054] dark:text-[#E1E8E4]">MSME Details</h2>
          <button
            type="button"
            onClick={() => onChange({
              ...value,
              msmeDetails: [
                ...value.msmeDetails,
                {
                  id: crypto.randomUUID(),
                  year: "",
                  status: "",
                  majorActivity: "",
                  udyamNumber: "",
                  turnover: "",
                  fileId: "",
                },
              ],
            })}
            className="kj-focus-ring inline-flex items-center gap-1 rounded-md bg-[#E94B0C] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#C93D08]"
          >
            <Icon name="arrow" className="h-3 w-3 rotate-[-45deg]" />
            Add Row
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead className="bg-[#E6FBF1] dark:bg-[#1B3B2C]">
              <tr className="text-[9px] font-bold uppercase tracking-wide text-[#176B4A] dark:text-[#B5E5C9]">
                <th className="px-2 py-3">Year</th>
                <th className="px-2 py-3">Status</th>
                <th className="px-2 py-3">Major Activity</th>
                <th className="px-2 py-3">Udyam No.</th>
                <th className="px-2 py-3">Turnover</th>
                <th className="px-2 py-3">Certificate</th>
                <th className="px-2 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {value.msmeDetails.length === 0 ? (
                <tr>
                  <td colSpan={7} className="border-b border-[#F1F4F2] px-3 py-6 text-center text-xs text-[#667085] dark:border-[#354A40] dark:text-[#AAB8B0]">
                    No MSME records added yet.
                  </td>
                </tr>
              ) : value.msmeDetails.map((row) => {
                const documentKey = `msme-${row.id}`;
                return (
                  <tr key={row.id} className="border-b border-[#F1F4F2] dark:border-[#354A40]">
                    <td className="px-2 py-2">
                      <select
                        aria-label="MSME financial year"
                        value={row.year}
                        onChange={(event) => updateMsme(row.id, "year", event.target.value)}
                        className={DOCUMENT_INPUT_CLASS}
                      >
                        <option value="">Select Year</option>
                        {PIBO_FINANCIAL_YEARS.map((year) => <option key={year}>{year}</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <select
                        aria-label="MSME status"
                        value={row.status}
                        onChange={(event) => updateMsme(row.id, "status", event.target.value)}
                        className={DOCUMENT_INPUT_CLASS}
                      >
                        <option value="">Select</option>
                        {PIBO_MSME_STATUSES.map((status) => <option key={status}>{status}</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <select
                        aria-label="MSME major activity"
                        value={row.majorActivity}
                        onChange={(event) => updateMsme(row.id, "majorActivity", event.target.value)}
                        className={DOCUMENT_INPUT_CLASS}
                      >
                        <option value="">Select Activity</option>
                        {PIBO_MSME_ACTIVITIES.map((activity) => <option key={activity}>{activity}</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <input
                        aria-label="Udyam number"
                        value={row.udyamNumber}
                        onChange={(event) => updateMsme(row.id, "udyamNumber", event.target.value)}
                        placeholder="Enter Udyam No."
                        className={DOCUMENT_INPUT_CLASS}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        aria-label="Turnover"
                        inputMode="decimal"
                        value={row.turnover}
                        onChange={(event) => updateMsme(row.id, "turnover", event.target.value)}
                        placeholder="Enter turnover"
                        className={DOCUMENT_INPUT_CLASS}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <DocumentFileControl
                        documentKey={documentKey}
                        registrationId={registrationId}
                        fileId={row.fileId}
                        fileName={row.fileName}
                        uploading={Boolean(uploadingKeys[documentKey])}
                        onUpload={uploadFile}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() => onChange({
                          ...value,
                          msmeDetails: value.msmeDetails.filter((item) => item.id !== row.id),
                        })}
                        aria-label="Remove MSME row"
                        className="kj-focus-ring flex h-8 w-8 items-center justify-center rounded-md text-[#B42318] transition hover:bg-[#FEF3F2] dark:hover:bg-[#3B2925]"
                      >
                        <Icon name="close" className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || Object.values(uploadingKeys).some(Boolean)}
          className="kj-focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#276749] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1F553B] disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? "Saving documents..." : "Save Company Documents"}
          {!saving && <Icon name="check-circle" className="h-4 w-4" />}
        </button>
      </div>
    </form>
  );
}
