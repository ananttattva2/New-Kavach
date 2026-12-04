import { Schema, deleteModel, model, models, type Model } from "mongoose";
import { WASTE_MODULE_IDS, type WasteModuleId } from "@/config/dashboard";
import type {
  PiboAddressData,
  PiboBasicInfo,
  PiboConsentData,
  PiboDocumentsData,
} from "@/config/pibo-registration";
import type { ComponentDetailRow, FgSkuAuditData, FinishedGoodRow, PcrContentRow, ProductComplianceImportFile, SupplierCtoRow, SupplierDetailRow } from "@/config/product-compliance";

export interface IPiboRegistration {
  createdBy: string;
  companyKey?: string;
  wasteModule: WasteModuleId;
  entityId: string;
  basicInfo: PiboBasicInfo;
  address: PiboAddressData | null;
  documents: PiboDocumentsData;
  consents: PiboConsentData | null;
  productCompliance: Record<string, FinishedGoodRow[]>;
  productComplianceImports: Record<string, ProductComplianceImportFile[]>;
  componentDetails: Record<string, ComponentDetailRow[]>;
  pcrContent: Record<string, PcrContentRow[]>;
  supplierDetails: Record<string, SupplierDetailRow[]>;
  supplierCto: Record<string, SupplierCtoRow[]>;
  fgSkuAudit: Record<string, FgSkuAuditData>;
  status: "draft" | "submitted";
  submittedAt: Date | null;
  savedSteps: {
    basic: boolean;
    address: boolean;
    documents: boolean;
    consents: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PiboRegistrationSchema = new Schema<IPiboRegistration>(
  {
    createdBy: { type: String, required: true, index: true },
    companyKey: { type: String, trim: true },
    wasteModule: { type: String, enum: WASTE_MODULE_IDS, default: "plastic-waste", required: true },
    entityId: { type: String, default: "pibo", required: true },
    basicInfo: { type: Schema.Types.Mixed, required: true },
    address: { type: Schema.Types.Mixed, default: null },
    documents: {
      type: Schema.Types.Mixed,
      default: () => ({ certificates: [], msmeDetails: [] }),
    },
    consents: { type: Schema.Types.Mixed, default: null },
    productCompliance: { type: Schema.Types.Mixed, default: () => ({}) },
    productComplianceImports: { type: Schema.Types.Mixed, default: () => ({}) },
    componentDetails: { type: Schema.Types.Mixed, default: () => ({}) },
    pcrContent: { type: Schema.Types.Mixed, default: () => ({}) },
    supplierDetails: { type: Schema.Types.Mixed, default: () => ({}) },
    supplierCto: { type: Schema.Types.Mixed, default: () => ({}) },
    fgSkuAudit: { type: Schema.Types.Mixed, default: () => ({}) },
    status: { type: String, enum: ["draft", "submitted"], default: "draft", index: true },
    submittedAt: { type: Date, default: null },
    savedSteps: {
      type: Schema.Types.Mixed,
      default: () => ({ basic: false, address: false, documents: false, consents: false }),
    },
  },
  { timestamps: true },
);

PiboRegistrationSchema.index({ createdBy: 1, wasteModule: 1 });
PiboRegistrationSchema.index(
  { createdBy: 1, wasteModule: 1, companyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { companyKey: { $type: "string" } },
    name: "unique_company_per_waste_module",
  },
);

// Next.js development HMR can retain a model compiled from an older schema and silently
// discard newly added fields. Recompile this model when the module is hot-reloaded.
if (process.env.NODE_ENV === "development" && models.PiboRegistration) {
  deleteModel("PiboRegistration");
}

const PiboRegistration =
  (models.PiboRegistration as Model<IPiboRegistration> | undefined) ??
  model<IPiboRegistration>("PiboRegistration", PiboRegistrationSchema);

export default PiboRegistration;
