export type CodeGenerationChoice = "Yes" | "No";

export interface FinishedGoodRow {
  id: string;
  systemCode: string;
  fgCode: string;
  fgDescription: string;
  skuPackQuantity: string;
  skuUom: string;
  productImageFileId: string;
  productImageName: string;
  generateComponentCode: CodeGenerationChoice;
  componentCode: string;
  componentDescription: string;
  componentImageFileId: string;
  componentImageName: string;
  packagingType: string;
  industryCategory: string;
  generateSupplierCode: CodeGenerationChoice;
  supplierCode: string;
  supplierName: string;
  supplierState: string;
  supplierType: string;
  supplierCategory: string;
}

export interface ProductComplianceImportFile {
  id: string;
  fileId: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt: string;
}

export const FINISHED_GOODS_EXCEL_HEADERS = [
  "System Code",
  "FG Code",
  "FG Description",
  "SKU Pack Quantity",
  "SKU UOM",
  "Product Image",
  "Generate Component Code",
  "Component Code",
  "Component Description",
  "Component Image",
  "Packaging Type",
  "Industry Category",
  "Generate Supplier Code",
  "Supplier Code",
  "Supplier Name",
  "Supplier State",
  "Supplier Type",
  "Supplier Category",
] as const;

export const SKU_UOM_OPTIONS = ["g", "kg", "ml", "L", "Nos", "Pack"] as const;
export const PACKAGING_TYPE_OPTIONS = ["Primary", "Secondary", "Tertiary", "Flexible", "Rigid", "Other"] as const;
export const INDUSTRY_CATEGORY_OPTIONS = ["Food & Beverage", "FMCG", "Pharmaceutical", "Cosmetics", "Textile", "Automotive", "Electronics", "Other"] as const;
export const SUPPLIER_TYPE_OPTIONS = ["Manufacturer", "Contract Manufacturer", "Co-Packaging", "Importer", "Distributor", "Not Applicable"] as const;
export const SUPPLIER_CATEGORY_OPTIONS = ["Producer", "Importer", "Brand Owner"] as const;

// ───────────────────────── Component Details ─────────────────────────

export interface ComponentDetailRow {
  id: string;
  importedFromExcel?: boolean;
  componentCode: string;
  componentDescription: string;
  polymerType: string;
  componentPolymer: string;
  polymerCode: string;
  categoryOfEpr: string;
  categoryIiType: string;
  containerCapacity: string;
  monolayerMultilayer: string;
  thicknessMicron: string;
}

export const COMPONENT_DETAIL_EXCEL_HEADERS = [
  "System Code",
  "SKU Code",
  "Component Code",
  "Component Description",
  "Supplier Name",
  "Polymer Type",
  "Component Polymer",
  "Polymer Code",
  "Category of EPR",
  "Category II Type",
  "Container Capacity",
  "Monolayer / Multilayer",
  "Thickness (Micron)",
] as const;

export interface SupplierDetailRow {
  id: string;
  sourceComponentId: string;
  supplierStatus: "Registered" | "Unregistered";
  foodGrade: "Yes" | "No";
  eprCertificateNumber: string;
  fssaiLicenseNumber: string;
  fssaiValidUpto: string;
}

export const SUPPLIER_DETAIL_EXCEL_HEADERS = [
  "System Code",
  "Component Code",
  "Component Description",
  "Name of Supplier",
  "Supplier State",
  "Supplier Status",
  "Food Grade",
  "EPR Certificate Number",
  "FSSAI Lic No",
  "FSSAI Valid Upto",
] as const;

export const POLYMER_TYPE_OPTIONS = [
  "PP", "PE", "LDPE", "LLDPE", "HDPE", "PET", "PVC", "PS", "ABS", "PC", "Nylon", "Others",
] as const;

export const CATEGORY_OF_EPR_OPTIONS = [
  "Category I", "Category II", "Category III", "Category IV", "Category V", "Not Applicable",
] as const;

// ───────────────────────── PCR Content Used ─────────────────────────

export const PCR_UOM_OPTIONS = [
  "MT", "KG", "Units", "Roll", "Nos", "Pcs", "Not Applicable",
] as const;

export const PCR_PPW_UOM_OPTIONS = ["KG", "GM"] as const;

export const PCR_CONTENT_EXCEL_HEADERS = [
  "System Code",
  "SKU Code",
  "Supplier Name",
  "Component Code",
  "Component Description",
  "Polymer Type",
  "Component Polymer",
  "Category of EPR",
  "Date of invoice",
  "Purchase Qty",
  "UOM",
  "Per Piece Weight",
  "PPW UOM",
  "Monthly purchase MT",
  "Recycled %",
  "Recycled QTY",
  "Recycled Rate",
  "Recycled Qrt Amount",
  "Virgin Rate",
  "Virgin Qty",
  "Virgin Qty Amount",
] as const;

export interface PcrContentRow {
  id: string;
  dateOfInvoice: string;
  purchaseQty: string;
  uom: string;
  perPieceWeight: string;
  ppwUom: string;
  recycledPercent: string;
  recycledRate: string;
  virginRate: string;
  virginQty: string;
  virginQtyAmount: string;
}

export const CATEGORY_II_TYPE_OPTIONS = [
  "Carry Bags",
  "Plastic Sheet or like material",
  "Non-woven Plastic carry bags",
] as const;

export const CONTAINER_CAPACITY_OPTIONS = [
  "containers < 0.9 l",
  "containers > 0.9l and < 4.9 l",
  "containers > 4.9 l",
] as const;

export const MONOLAYER_MULTILAYER_OPTIONS = ["MultiLayer", "MonoLayer", "Not Applicable"] as const;

// ───────────────────────── Supplier CTO Check ─────────────────────────

export const CTO_AVAILABILITY_OPTIONS = ["Available", "Not Available"] as const;
export const REGISTRATION_STATUS_OPTIONS = ["Approved", "In Progress", "Pending"] as const;

export interface SupplierCtoRow {
  id: string;
  sourceSupplierId: string;
  registrationStatus: "Approved" | "In Progress" | "Pending";
  ctoAvailability: "Available" | "Not Available";
  ctoPlantNo: string;
  ctoPlantName: string;
  ctoStartDate: string;
  ctoValidUpto: string;
  ctoFileId: string;
  ctoFileName: string;
}

export const SUPPLIER_CTO_EXCEL_HEADERS = [
  "Supplier Name",
  "Supplier Status",
  "Registration Status",
  "EPR Certificate Number",
  "CTO AV/NA",
  "CTO Plant No",
  "CTO Plant Name",
  "CTO Start Date",
  "CTO Valid Upto",
] as const;

// ───────────────────────── FG / SKU Audit Remarks ─────────────────────────

export const COMPLIANCE_STATUS_OPTIONS = ["Compliant", "Non-Compliant"] as const;

export interface FgSkuAuditRow {
  id: string;
  sourceComponentId: string;
  componentCompliance: "Compliant" | "Non-Compliant";
  auditorRemarks: string;
  additionalDocumentFileId: string;
  additionalDocumentFileName: string;
  managerRemarks: string;
}

export interface FgSkuSkuExtra {
  additionalDocumentFileId: string;
  additionalDocumentFileName: string;
  additionalDocumentFileKey: string;
  managerRemarks: string;
}

export interface FgSkuAuditData {
  componentRows: FgSkuAuditRow[];
  skuExtras: Record<string, FgSkuSkuExtra>;
}

export const FG_SKU_AUDIT_EXCEL_HEADERS = [
  "SKU Code",
  "SKU Description",
  "Component Code",
  "Component Description",
  "Supplier Name",
  "Supplier Status",
  "Polymer Type",
  "Category of EPR",
  "Component Compliance",
  "Auditor Remarks",
  "Manager Remarks",
] as const;
