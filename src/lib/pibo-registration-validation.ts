import { z } from "zod";
import {
  INDIAN_STATES_AND_TERRITORIES,
  PIBO_CATEGORIES,
  PIBO_CERTIFICATE_TYPES,
  PIBO_CONSENT_CATEGORIES,
  PIBO_CTO_CCA_TYPES,
  PIBO_CTO_REGULATIONS,
  PIBO_COMPANY_TYPES,
  PIBO_FINANCIAL_YEARS,
  PIBO_CGWA_REQUIREMENTS,
  PIBO_INDUSTRY_TYPES,
  PIBO_MSME_ACTIVITIES,
  PIBO_MSME_STATUSES,
  PIBO_UOM_OPTIONS,
  PIBO_WATER_SOURCES,
} from "@/config/pibo-registration";

const optionalText = (maxLength: number) => z.string().trim().max(maxLength);
const optionalFileId = z.union([z.literal(""), z.string().regex(/^[a-f\d]{24}$/i)]);

export const piboBasicInfoSchema = z.object({
  legalName: z.string().trim().min(1).max(200),
  tradeName: z.string().trim().min(1).max(200),
  companyGroupName: z.string().trim().min(1).max(200),
  companyType: z.union([z.literal(""), z.enum(PIBO_COMPANY_TYPES)]),
  financialYear: z.enum(PIBO_FINANCIAL_YEARS),
  piboCategory: z.enum(PIBO_CATEGORIES),
  authorisedName: z.string().trim().min(1).max(120),
  authorisedPhone: z.string().regex(/^\d{10}$/),
  authorisedEmail: z.string().trim().email().max(254),
  coordinatingName: optionalText(120),
  coordinatingPhone: z.union([z.literal(""), z.string().regex(/^\d{10}$/)]),
  coordinatingEmail: z.union([z.literal(""), z.string().trim().email().max(254)]),
});

const officeAddressSchema = z.object({
  line1: z.string().trim().min(1).max(200),
  line2: optionalText(200),
  line3: optionalText(200),
  state: z.enum(INDIAN_STATES_AND_TERRITORIES),
  city: z.string().trim().min(1).max(120),
  postalCode: z.string().regex(/^\d{6}$/),
});

export const piboAddressSchema = z.object({
  registered: officeAddressSchema,
  communication: officeAddressSchema.optional(),
  sameAsRegistered: z.boolean(),
}).superRefine((address, context) => {
  if (!address.sameAsRegistered && !address.communication) {
    context.addIssue({
      code: "custom",
      path: ["communication"],
      message: "Enter the communication office address or mark it as the registered address.",
    });
  }
});

const certificateTypeSchema = z.enum(
  PIBO_CERTIFICATE_TYPES.map((certificate) => certificate.id) as [
    (typeof PIBO_CERTIFICATE_TYPES)[number]["id"],
    ...(typeof PIBO_CERTIFICATE_TYPES)[number]["id"][],
  ],
);

const certificateSchema = z.object({
  type: certificateTypeSchema,
  certificateNumber: optionalText(100),
  date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  fileId: optionalFileId,
});

const msmeRecordSchema = z.object({
  id: z.string().regex(/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i),
  year: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}$/)]),
  status: z.union([z.literal(""), z.enum(PIBO_MSME_STATUSES)]),
  majorActivity: z.union([z.literal(""), z.enum(PIBO_MSME_ACTIVITIES)]),
  udyamNumber: optionalText(60),
  turnover: z.union([z.literal(""), z.string().regex(/^\d{1,15}(\.\d{1,2})?$/)]),
  fileId: optionalFileId,
});

export const piboDocumentsSchema = z.object({
  certificates: z.array(certificateSchema).length(PIBO_CERTIFICATE_TYPES.length),
  msmeDetails: z.array(msmeRecordSchema).max(50),
}).superRefine((documents, context) => {
  const types = documents.certificates.map((certificate) => certificate.type);
  if (new Set(types).size !== PIBO_CERTIFICATE_TYPES.length) {
    context.addIssue({
      code: "custom",
      path: ["certificates"],
      message: "Each certificate type must appear once.",
    });
  }
});

const idSchema = z.string().regex(/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i);
const consentDateSchema = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);
const boundedString = z.string().max(300);
const contactDetailsSchema = z.object({
  name: optionalText(120),
  designation: optionalText(120),
  phone: optionalText(30),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
});

const productionCapacitySchema = z.object({
  id: idSchema,
  plantName: optionalText(120),
  productName: optionalText(120),
  quantity: optionalText(40),
  uom: z.union([z.literal(""), z.enum(PIBO_UOM_OPTIONS)]),
});

export const piboConsentSchema = z.object({
  numberOfPlantLocations: z.number().int().min(1).max(100),
  cteDetails: z.array(z.object({
    id: idSchema,
    plantName: optionalText(120),
    consentNumber: optionalText(100),
    category: z.union([z.literal(""), z.enum(PIBO_CONSENT_CATEGORIES)]),
    issueDate: consentDateSchema,
    validUpto: consentDateSchema,
    plantLocation: optionalText(120),
    plantAddress: boundedString,
    factoryHead: contactDetailsSchema,
    contactPerson: contactDetailsSchema,
    fileId: optionalFileId,
  })).max(100),
  cteProductionCapacity: z.array(productionCapacitySchema).max(200),
  ctoDetails: z.array(z.object({
    id: idSchema,
    consentType: z.union([z.literal(""), z.enum(PIBO_CTO_CCA_TYPES)]),
    plantName: optionalText(120),
    industryType: z.union([z.literal(""), z.enum(PIBO_INDUSTRY_TYPES)]),
    category: z.union([z.literal(""), z.enum(PIBO_CONSENT_CATEGORIES)]),
    consentOrderNumber: optionalText(100),
    issueDate: consentDateSchema,
    validUpto: consentDateSchema,
    plantLocation: optionalText(120),
    plantAddress: boundedString,
    factoryHead: contactDetailsSchema,
    contactPerson: contactDetailsSchema,
    fileId: optionalFileId,
  })).max(100),
  ctoProducts: z.array(productionCapacitySchema).max(200),
  additionalPlantDetails: z.array(z.object({
    id: idSchema,
    plantName: optionalText(120),
    totalCapitalInvestment: optionalText(40),
    waterSource: z.union([z.literal(""), z.enum(PIBO_WATER_SOURCES)]),
    cgwaNocRequirement: z.union([z.literal(""), z.enum(PIBO_CGWA_REQUIREMENTS)]),
  })).max(100),
  regulationsCovered: z.array(z.enum(PIBO_CTO_REGULATIONS)).max(3),
  waterRegulations: z.array(z.object({
    id: idSchema,
    plantName: optionalText(120),
    description: optionalText(200),
    permittedQuantity: optionalText(40),
    uom: z.union([z.literal(""), z.enum(PIBO_UOM_OPTIONS)]),
  })).max(200),
  airRegulations: z.array(z.object({
    id: idSchema,
    plantName: optionalText(120),
    parameters: optionalText(200),
    permissibleLimit: optionalText(60),
    uom: z.union([z.literal(""), z.enum(PIBO_UOM_OPTIONS)]),
  })).max(200),
  hazardousWasteRegulations: z.array(z.object({
    id: idSchema,
    plantName: optionalText(120),
    wasteName: optionalText(200),
    disposalFacility: optionalText(200),
    quantity: optionalText(40),
    uom: z.union([z.literal(""), z.enum(PIBO_UOM_OPTIONS)]),
  })).max(200),
}).superRefine((consents, context) => {
  if (consents.cteDetails.length !== consents.numberOfPlantLocations) {
    context.addIssue({
      code: "custom",
      path: ["cteDetails"],
      message: "CTE rows must match the number of plant locations.",
    });
  }
  if (consents.ctoDetails.length !== consents.numberOfPlantLocations) {
    context.addIssue({
      code: "custom",
      path: ["ctoDetails"],
      message: "CTO/CCA rows must match the number of plant locations.",
    });
  }
});
