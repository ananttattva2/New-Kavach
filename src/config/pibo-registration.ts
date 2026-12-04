export const PIBO_REGISTRATION_STEPS = [
  { id: "basic", label: "Client Basic Info" },
  { id: "address", label: "Company Address" },
  { id: "documents", label: "Company Documents" },
  { id: "consents", label: "CTE & CTO/CCA" },
] as const;

export type PiboRegistrationStepId = (typeof PIBO_REGISTRATION_STEPS)[number]["id"];

export const PIBO_COMPANY_TYPES = [
  "Private Limited Company",
  "Public Limited Company",
  "Limited Liability Partnership",
  "Partnership",
  "Proprietorship",
  "Other",
] as const;

export const PIBO_FINANCIAL_YEARS = [
  "2026-27",
  "2025-26",
  "2024-25",
  "2023-24",
  "2022-23",
] as const;

export const PIBO_CATEGORIES = ["Producer", "Importer", "Brand Owner"] as const;
export const PIBO_MSME_STATUSES = ["Micro", "Small", "Medium"] as const;
export const PIBO_MSME_ACTIVITIES = ["Manufacturing", "Services", "Trading"] as const;

export const INDIAN_STATES_AND_TERRITORIES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export const PIBO_CERTIFICATE_TYPES = [
  { id: "gst", label: "GST Certificate" },
  { id: "cin", label: "CIN Document" },
  { id: "pan", label: "PAN Card" },
  { id: "factory-license", label: "Factory License" },
  { id: "epr", label: "EPR Certificate" },
  { id: "iec", label: "IEC Certificate" },
  { id: "dic-dcssi", label: "DIC/DCSSI Certificate" },
] as const;

export type PiboCertificateType = (typeof PIBO_CERTIFICATE_TYPES)[number]["id"];

export interface PiboBasicInfo {
  legalName: string;
  tradeName: string;
  companyGroupName: string;
  companyType: string;
  financialYear: string;
  piboCategory: string;
  authorisedName: string;
  authorisedPhone: string;
  authorisedEmail: string;
  coordinatingName: string;
  coordinatingPhone: string;
  coordinatingEmail: string;
}

export interface PiboOfficeAddress {
  line1: string;
  line2: string;
  line3: string;
  state: string;
  city: string;
  postalCode: string;
}

export interface PiboAddressData {
  registered: PiboOfficeAddress;
  communication: PiboOfficeAddress;
  sameAsRegistered: boolean;
}

export interface PiboCertificateRecord {
  type: PiboCertificateType;
  certificateNumber: string;
  date: string;
  fileId: string;
  fileName?: string;
}

export interface PiboMsmeRecord {
  id: string;
  year: string;
  status: string;
  majorActivity: string;
  udyamNumber: string;
  turnover: string;
  fileId: string;
  fileName?: string;
}

export interface PiboDocumentsData {
  certificates: PiboCertificateRecord[];
  msmeDetails: PiboMsmeRecord[];
}

export const PIBO_CONSENT_CATEGORIES = ["Red", "Orange", "Green", "White"] as const;
export const PIBO_INDUSTRY_TYPES = ["Micro", "Small", "Medium", "Large"] as const;
export const PIBO_CTO_CCA_TYPES = ["Fresh", "Renewal", "Amendment"] as const;
export const PIBO_CTO_REGULATIONS = ["Water", "Air", "Hazardous Waste"] as const;
export const PIBO_UOM_OPTIONS = ["KLD", "KL/Day", "MT/Year", "MT", "Nos"] as const;
export const PIBO_WATER_SOURCES = ["Ground Water", "Bore Well", "Both", "None"] as const;
export const PIBO_CGWA_REQUIREMENTS = ["Required", "Not Required", "Not Applicable"] as const;

export interface PiboContactDetails {
  name: string;
  designation: string;
  phone: string;
  email: string;
}

export interface PiboCtePlantDetail {
  id: string;
  plantName: string;
  consentNumber: string;
  category: string;
  issueDate: string;
  validUpto: string;
  plantLocation: string;
  plantAddress: string;
  factoryHead: PiboContactDetails;
  contactPerson: PiboContactDetails;
  fileId: string;
  fileName?: string;
}

export interface PiboCtoPlantDetail {
  id: string;
  consentType: string;
  plantName: string;
  industryType: string;
  category: string;
  consentOrderNumber: string;
  issueDate: string;
  validUpto: string;
  plantLocation: string;
  plantAddress: string;
  factoryHead: PiboContactDetails;
  contactPerson: PiboContactDetails;
  fileId: string;
  fileName?: string;
}

export interface PiboProductionCapacity {
  id: string;
  plantName: string;
  productName: string;
  quantity: string;
  uom: string;
}

export interface PiboAdditionalPlantDetail {
  id: string;
  plantName: string;
  totalCapitalInvestment: string;
  waterSource: string;
  cgwaNocRequirement: string;
}

export interface PiboWaterRegulation {
  id: string;
  plantName: string;
  description: string;
  permittedQuantity: string;
  uom: string;
}

export interface PiboAirRegulation {
  id: string;
  plantName: string;
  parameters: string;
  permissibleLimit: string;
  uom: string;
}

export interface PiboHazardousWasteRegulation {
  id: string;
  plantName: string;
  wasteName: string;
  disposalFacility: string;
  quantity: string;
  uom: string;
}

export interface PiboConsentData {
  numberOfPlantLocations: number;
  cteDetails: PiboCtePlantDetail[];
  cteProductionCapacity: PiboProductionCapacity[];
  ctoDetails: PiboCtoPlantDetail[];
  ctoProducts: PiboProductionCapacity[];
  additionalPlantDetails: PiboAdditionalPlantDetail[];
  regulationsCovered: string[];
  waterRegulations: PiboWaterRegulation[];
  airRegulations: PiboAirRegulation[];
  hazardousWasteRegulations: PiboHazardousWasteRegulation[];
}
