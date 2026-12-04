import type { ComponentDetailRow, FinishedGoodRow, SupplierCtoRow, SupplierDetailRow } from "@/config/product-compliance";
import { normalizeCompanyName } from "@/lib/company-identity";

export type SupplierSource = {
  id: string;
  memberSupplierIds: string[];
  identityKey: string;
  supplierName: string;
  supplierState: string;
  supplierStatus: "Registered" | "Unregistered";
  eprCertificateNumber: string;
};

function emptyCtoRow(id: string, sourceSupplierId: string): SupplierCtoRow {
  return {
    id,
    sourceSupplierId,
    registrationStatus: "In Progress",
    ctoAvailability: "Not Available",
    ctoPlantNo: "",
    ctoPlantName: "",
    ctoStartDate: "",
    ctoValidUpto: "",
    ctoFileId: "",
    ctoFileName: "",
  };
}

function hydrateRow(row: SupplierCtoRow): SupplierCtoRow {
  return {
    ...emptyCtoRow(row.id, row.sourceSupplierId),
    ...row,
    ctoPlantNo: row.ctoPlantNo ?? "",
    ctoPlantName: row.ctoPlantName ?? "",
    ctoStartDate: row.ctoStartDate ?? "",
    ctoValidUpto: row.ctoValidUpto ?? "",
    ctoFileId: row.ctoFileId ?? "",
    ctoFileName: row.ctoFileName ?? "",
  };
}

function supplierIdentity(supplierName: string, supplierCode: string, fallbackId: string) {
  const normalizedName = normalizeCompanyName(supplierName);
  if (normalizedName) return `name:${normalizedName}`;
  const normalizedCode = supplierCode.trim().toUpperCase().replace(/\s+/g, "");
  return normalizedCode ? `code:${normalizedCode}` : `row:${fallbackId}`;
}

function mergeCtoRows(current: SupplierCtoRow, incoming: SupplierCtoRow): SupplierCtoRow {
  const statusPriority = { Pending: 0, "In Progress": 1, Approved: 2 } as const;
  const useIncomingFile = !current.ctoFileId && Boolean(incoming.ctoFileId);
  return {
    ...current,
    id: useIncomingFile ? incoming.id : current.id,
    sourceSupplierId: current.sourceSupplierId,
    registrationStatus: statusPriority[incoming.registrationStatus] > statusPriority[current.registrationStatus]
      ? incoming.registrationStatus
      : current.registrationStatus,
    ctoAvailability: current.ctoAvailability === "Available" || incoming.ctoAvailability === "Available"
      ? "Available"
      : "Not Available",
    ctoPlantNo: current.ctoPlantNo || incoming.ctoPlantNo,
    ctoPlantName: current.ctoPlantName || incoming.ctoPlantName,
    ctoStartDate: current.ctoStartDate || incoming.ctoStartDate,
    ctoValidUpto: current.ctoValidUpto || incoming.ctoValidUpto,
    ctoFileId: current.ctoFileId || incoming.ctoFileId,
    ctoFileName: current.ctoFileName || incoming.ctoFileName,
  };
}

export function savedCtoRowsBySupplier(sources: Map<string, SupplierSource>, existingRows: SupplierCtoRow[]) {
  const canonicalIdByMember = new Map<string, string>();
  for (const source of sources.values()) {
    for (const memberId of source.memberSupplierIds) canonicalIdByMember.set(memberId, source.id);
  }

  const existingByCanonicalId = new Map<string, SupplierCtoRow>();
  for (const row of existingRows) {
    const canonicalId = canonicalIdByMember.get(row.sourceSupplierId);
    if (!canonicalId) continue;
    const hydrated = { ...hydrateRow(row), sourceSupplierId: canonicalId };
    const current = existingByCanonicalId.get(canonicalId);
    existingByCanonicalId.set(canonicalId, current ? mergeCtoRows(current, hydrated) : hydrated);
  }

  return existingByCanonicalId;
}

export function rowsForUniqueSuppliers(sources: Map<string, SupplierSource>, existingRows: SupplierCtoRow[]) {
  const existingByCanonicalId = savedCtoRowsBySupplier(sources, existingRows);
  return [...sources.values()].map((source) =>
    existingByCanonicalId.get(source.id) ?? emptyCtoRow(crypto.randomUUID(), source.id),
  );
}

// Build a map of supplier identity details from finished goods / component
// rows so Supplier Name and Supplier Status can be shown read-only.
export function buildSupplierSources(
  finishedGoodRows: FinishedGoodRow[],
  componentRows: ComponentDetailRow[],
  supplierRows: SupplierDetailRow[],
): Map<string, SupplierSource> {
  const sourcesByIdentity = new Map<string, SupplierSource>();

  const bySourceComponentId = new Map<string, { supplierName: string; supplierState: string; supplierCode: string }>();
  for (const fg of finishedGoodRows) {
    bySourceComponentId.set(fg.id, {
      supplierName: fg.supplierName ?? "",
      supplierState: fg.supplierState ?? "",
      supplierCode: fg.supplierCode ?? "",
    });
  }
  for (const comp of componentRows) {
    const existing = bySourceComponentId.get(comp.id);
    bySourceComponentId.set(comp.id, {
      supplierName: existing?.supplierName ?? "",
      supplierState: existing?.supplierState ?? "",
      supplierCode: existing?.supplierCode ?? "",
    });
  }

  for (const supplier of supplierRows) {
    const identity = bySourceComponentId.get(supplier.sourceComponentId) ?? { supplierName: "", supplierState: "", supplierCode: "" };
    const identityKey = supplierIdentity(identity.supplierName, identity.supplierCode, supplier.id);
    const existing = sourcesByIdentity.get(identityKey);
    if (existing) {
      existing.memberSupplierIds.push(supplier.id);
      if (supplier.supplierStatus === "Registered") existing.supplierStatus = "Registered";
      if (!existing.eprCertificateNumber && supplier.eprCertificateNumber) {
        existing.eprCertificateNumber = supplier.eprCertificateNumber;
      }
      if (!existing.supplierState && identity.supplierState) existing.supplierState = identity.supplierState;
      continue;
    }
    sourcesByIdentity.set(identityKey, {
      id: supplier.id,
      memberSupplierIds: [supplier.id],
      identityKey,
      supplierName: identity.supplierName,
      supplierState: identity.supplierState,
      supplierStatus: supplier.supplierStatus,
      eprCertificateNumber: supplier.eprCertificateNumber,
    });
  }

  return new Map([...sourcesByIdentity.values()].map((source) => [source.id, source]));
}
