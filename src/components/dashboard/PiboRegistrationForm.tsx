"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/dashboard/Icon";
import {
  PIBO_CATEGORIES,
  PIBO_CERTIFICATE_TYPES,
  PIBO_COMPANY_TYPES,
  PIBO_FINANCIAL_YEARS,
  PIBO_REGISTRATION_STEPS,
  type PiboAddressData,
  type PiboBasicInfo,
  type PiboConsentData,
  type PiboDocumentsData,
  type PiboRegistrationStepId,
} from "@/config/pibo-registration";
import type { WasteModuleId } from "@/config/dashboard";
import { PiboAddressStep, PiboDocumentsStep } from "@/components/dashboard/PiboRegistrationSteps";
import PiboConsentsStep from "@/components/dashboard/PiboConsentsStep";

type BasicInfo = PiboBasicInfo;

type FieldIconName = "building" | "text" | "layers" | "calendar" | "category" | "person" | "phone" | "email";
type SavedSteps = { basic: boolean; address: boolean; documents: boolean; consents: boolean };

function emptyOfficeAddress() {
  return { line1: "", line2: "", line3: "", state: "", city: "", postalCode: "" };
}

function emptyAddress(): PiboAddressData {
  return {
    registered: emptyOfficeAddress(),
    communication: emptyOfficeAddress(),
    sameAsRegistered: true,
  };
}

function emptyDocuments(): PiboDocumentsData {
  return {
    certificates: PIBO_CERTIFICATE_TYPES.map((certificate) => ({
      type: certificate.id,
      certificateNumber: "",
      date: "",
      fileId: "",
    })),
    msmeDetails: [],
  };
}

function emptyConsents(): PiboConsentData {
  const contact = () => ({ name: "", designation: "", phone: "", email: "" });
  return {
    numberOfPlantLocations: 1,
    cteDetails: [{
      id: "00000000-0000-4000-8000-000000000001",
      plantName: "Plant 1",
      consentNumber: "",
      category: "",
      issueDate: "",
      validUpto: "",
      plantLocation: "",
      plantAddress: "",
      factoryHead: contact(),
      contactPerson: contact(),
      fileId: "",
    }],
    cteProductionCapacity: [],
    ctoDetails: [{
      id: "00000000-0000-4000-8000-000000000002",
      consentType: "",
      plantName: "Plant 1",
      industryType: "",
      category: "",
      consentOrderNumber: "",
      issueDate: "",
      validUpto: "",
      plantLocation: "",
      plantAddress: "",
      factoryHead: contact(),
      contactPerson: contact(),
      fileId: "",
    }],
    ctoProducts: [],
    additionalPlantDetails: [],
    regulationsCovered: [],
    waterRegulations: [],
    airRegulations: [],
    hazardousWasteRegulations: [],
  };
}

async function readApiResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || "We could not save your changes. Please try again.");
  }
  return payload;
}

const FIELD_ICON: Record<FieldIconName, ReactNode> = {
  building: <><path d="M4 20V5l8-2v17M12 9h8v11M2 20h20" /><path d="M7 7h1m-1 4h1m-1 4h1m9-3h1m-1 4h1" /></>,
  text: <><path d="M4 6h16M12 6v13M8 19h8" /><path d="m7 10-3 4m0 0h6m-6 0 3-4" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M7 3v4m10-4v4M4 10h16M8 14h2m4 0h2m-8 3h2" /></>,
  category: <><path d="M4 19V9l5 3V8l5 4V5l6-2v16H4Z" /><path d="M8 16h.01m4 0h.01m4 0h.01" /></>,
  person: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20v-1a7 7 0 0 1 14 0v1H5Z" /></>,
  phone: <><path d="M7 3H4.5A1.5 1.5 0 0 0 3 4.5C3 13.6 10.4 21 19.5 21a1.5 1.5 0 0 0 1.5-1.5V17l-5-2-1.5 2a14 14 0 0 1-6.5-6.5L10 9 8 4H7Z" /></>,
  email: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
};

function FieldAdornment({ icon }: { icon: FieldIconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 text-[#98A2B3]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {FIELD_ICON[icon]}
    </svg>
  );
}

function FormField({
  label,
  id,
  icon,
  required = false,
  children,
}: {
  label: string;
  id: string;
  icon: FieldIconName;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label htmlFor={id} className="block min-w-0">
      <span className="mb-2 block text-xs font-medium text-[#344054] dark:text-[#D0D9D4]">
        {label}
        {required && <span className="ml-1 text-[#E5483B]">*</span>}
      </span>
      <span className="relative block">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
          <FieldAdornment icon={icon} />
        </span>
        {children}
      </span>
    </label>
  );
}

const CONTROL_CLASS =
  "h-10 w-full rounded-md border border-[#D0D5DD] bg-white pl-10 pr-3 text-[13px] text-[#344054] shadow-sm outline-none transition placeholder:text-[#98A2B3] focus:border-[#E65B25] focus:ring-2 focus:ring-[#E65B25]/15 dark:border-[#3A4A42] dark:bg-[#192720] dark:text-[#E7EEE9] dark:placeholder:text-[#829188]";

function SectionHeading({ icon, children }: { icon: "building" | "person"; children: ReactNode }) {
  return (
    <h2 className="mb-5 flex items-center gap-2.5 text-sm font-semibold text-[#344054] dark:text-[#E1E8E4]">
      <span className="text-[#E65B25]">
        <Icon name={icon === "building" ? "factory" : "clients"} className="h-4 w-4" />
      </span>
      {children}
    </h2>
  );
}

export default function PiboRegistrationForm({
  wasteModule = "plastic-waste",
  entityId = "pibo",
}: {
  wasteModule?: WasteModuleId;
  entityId?: string;
}) {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState<PiboRegistrationStepId>("basic");
  const [registrationId, setRegistrationId] = useState("");
  const [address, setAddress] = useState<PiboAddressData>(emptyAddress);
  const [documents, setDocuments] = useState<PiboDocumentsData>(emptyDocuments);
  const [consents, setConsents] = useState<PiboConsentData>(emptyConsents);
  const [savedSteps, setSavedSteps] = useState<SavedSteps>({
    basic: false,
    address: false,
    documents: false,
    consents: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitConfirmationOpen, setSubmitConfirmationOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const confirmSubmitButtonRef = useRef<HTMLButtonElement>(null);
  const [basicInfo, setBasicInfo] = useState<BasicInfo>({
    legalName: "",
    tradeName: "",
    companyGroupName: "",
    companyType: "",
    financialYear: "",
    piboCategory: "Producer",
    authorisedName: "",
    authorisedPhone: "",
    authorisedEmail: "",
    coordinatingName: "",
    coordinatingPhone: "",
    coordinatingEmail: "",
  });

  useEffect(() => {
    const existingId = new URLSearchParams(window.location.search).get("registrationId");
    if (!existingId) return;

    let isMounted = true;
    const loadingTimer = window.setTimeout(() => {
      if (isMounted) setLoading(true);
    }, 0);
    fetch(`/api/pibo-registrations/${encodeURIComponent(existingId)}`)
      .then((response) => readApiResponse<{
        registrationId: string;
        basicInfo: BasicInfo;
        address: PiboAddressData | null;
        documents: PiboDocumentsData;
        consents: PiboConsentData | null;
        status: "draft" | "submitted";
        savedSteps: SavedSteps;
      }>(response))
      .then((registration) => {
        if (!isMounted) return;
        setRegistrationId(existingId);
        setBasicInfo(registration.basicInfo);
        setAddress(registration.address ?? emptyAddress());
        const savedDocuments = registration.documents ?? emptyDocuments();
        const certificatesByType = new Map(
          savedDocuments.certificates.map((certificate) => [certificate.type, certificate]),
        );
        setDocuments({
          certificates: PIBO_CERTIFICATE_TYPES.map((certificate) =>
            certificatesByType.get(certificate.id) ?? {
              type: certificate.id,
              certificateNumber: "",
              date: "",
              fileId: "",
            },
          ),
          msmeDetails: savedDocuments.msmeDetails ?? [],
        });
        const savedConsents = registration.consents ?? emptyConsents();
        setConsents(savedConsents);
        const loadedSteps = {
          basic: registration.savedSteps?.basic ?? true,
          address: registration.savedSteps?.address ?? false,
          documents: registration.savedSteps?.documents ?? false,
          consents: registration.savedSteps?.consents ?? false,
        };
        setSavedSteps(loadedSteps);
        setSubmitted(registration.status === "submitted");
        setActiveStep(
          loadedSteps.consents || loadedSteps.documents
            ? "consents"
            : loadedSteps.address ? "documents" : "address",
        );
      })
      .catch((error) => {
        if (isMounted) setErrorMessage(error instanceof Error ? error.message : "We could not load this registration.");
      })
      .finally(() => {
        window.clearTimeout(loadingTimer);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
      window.clearTimeout(loadingTimer);
    };
  }, []);

  useEffect(() => {
    if (!submitConfirmationOpen) return;
    confirmSubmitButtonRef.current?.focus();

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) setSubmitConfirmationOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [submitConfirmationOpen, saving]);

  function updateField(field: keyof BasicInfo, value: string) {
    setBasicInfo((current) => ({ ...current, [field]: value }));
  }

  async function saveBasicInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        registrationId ? `/api/pibo-registrations/${registrationId}` : "/api/pibo-registrations",
        {
          method: registrationId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            registrationId
              ? { section: "basic", data: basicInfo }
              : { basicInfo, wasteModule, entityId },
          ),
        },
      );
      const result = await readApiResponse<{ registrationId?: string; savedSteps?: SavedSteps }>(response);
      const savedRegistrationId = registrationId || result.registrationId;
      if (!savedRegistrationId) throw new Error("The registration was saved, but its ID was not returned.");

      setRegistrationId(savedRegistrationId);
      setSavedSteps((current) => ({ ...current, ...(result.savedSteps ?? {}), basic: true }));
      if (!registrationId) {
        router.replace(
          `/dashboard/plastic-waste/add-client/pibo?registrationId=${encodeURIComponent(savedRegistrationId)}`,
          { scroll: false },
        );
      }
      setActiveStep("address");
      setSuccessMessage("Client basic information saved.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We could not save the client details.");
    } finally {
      setSaving(false);
    }
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!registrationId) return;
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "address", data: address }),
      });
      const result = await readApiResponse<{ savedSteps: SavedSteps }>(response);
      setSavedSteps(result.savedSteps);
      setActiveStep("documents");
      setSuccessMessage("Company address saved.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We could not save the address.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadDocument(documentKey: string, file: File) {
    if (!registrationId) throw new Error("Save client basic information before uploading documents.");

    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(
      `/api/pibo-registrations/${registrationId}/files/${encodeURIComponent(documentKey)}`,
      { method: "POST", body: formData },
    );
    return readApiResponse<{ fileId: string; fileName: string }>(response);
  }

  async function saveDocuments(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!registrationId) return;
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "documents", data: documents }),
      });
      const result = await readApiResponse<{ savedSteps: SavedSteps }>(response);
      setSavedSteps(result.savedSteps);
      setActiveStep("consents");
      setSuccessMessage("Company document details saved.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We could not save the company documents.");
    } finally {
      setSaving(false);
    }
  }

  async function persistConsents(submitClient: boolean) {
    if (!registrationId) return;
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/pibo-registrations/${registrationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "consents", data: consents, submitClient }),
      });
      const result = await readApiResponse<{
        savedSteps: SavedSteps;
        status: "draft" | "submitted";
      }>(response);
      setSavedSteps(result.savedSteps);
      setSubmitted(result.status === "submitted");
      setSuccessMessage(
        submitClient ? "Client registration submitted." : "CTE and CTO/CCA details saved.",
      );
      if (submitClient) {
        router.push(
          `/dashboard/plastic-waste/audit/${encodeURIComponent(registrationId)}?submitted=1`,
        );
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We could not save the consent details.");
    } finally {
      setSaving(false);
    }
  }

  async function saveConsents(event: FormEvent<HTMLFormElement>, submitClient: boolean) {
    event.preventDefault();
    if (submitClient) {
      setErrorMessage("");
      setSuccessMessage("");
      setSubmitConfirmationOpen(true);
      return;
    }
    await persistConsents(false);
  }

  async function confirmSubmitClient() {
    setSubmitConfirmationOpen(false);
    await persistConsents(true);
  }

  return (
    <div>
      {submitConfirmationOpen && (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-[#172B24]/40 p-4 backdrop-blur-[1px]"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target && !saving) setSubmitConfirmationOpen(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="submit-client-title"
            aria-describedby="submit-client-description"
            className="w-full max-w-[430px] overflow-hidden rounded-xl border border-[#DCE7DF] bg-white shadow-[0_24px_70px_rgba(23,43,36,0.22)] dark:border-[#3A4A42] dark:bg-[#1D2C24]"
          >
            <div className="flex gap-3 px-5 pb-4 pt-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E7F0FF] text-[#2F6FED] dark:bg-[#253B55] dark:text-[#8EB5FF]">
                <Icon name="check-circle" className="h-5 w-5" />
              </span>
              <div>
                <h2 id="submit-client-title" className="text-base font-semibold text-[#172B24] dark:text-[#F0F5F2]">
                  Submit Client for Pre-Audit Check
                </h2>
                <p id="submit-client-description" className="mt-1 text-sm leading-5 text-[#667085] dark:text-[#AAB8B0]">
                  Do you want to submit this client and start the Pre-Audit Check process?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#EEF1EF] bg-[#FAFBFA] px-5 py-3 dark:border-[#354A40] dark:bg-[#192720]">
              <button
                type="button"
                disabled={saving}
                onClick={() => setSubmitConfirmationOpen(false)}
                className="kj-focus-ring min-h-9 rounded-md border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] transition hover:bg-[#F4F7F5] disabled:opacity-50 dark:border-[#45574D] dark:bg-[#26362E] dark:text-[#E1E8E4]"
              >
                Cancel
              </button>
              <button
                ref={confirmSubmitButtonRef}
                type="button"
                disabled={saving}
                onClick={confirmSubmitClient}
                className="kj-focus-ring min-h-9 rounded-md bg-[#12A150] px-4 text-sm font-semibold text-white transition hover:bg-[#078647] disabled:cursor-wait disabled:opacity-60"
              >
                {saving ? "Submitting..." : "Yes"}
              </button>
            </div>
          </section>
        </div>
      )}
      {(errorMessage || successMessage || loading) && (
        <div className="mb-4 space-y-2" aria-live="polite">
          {errorMessage && (
            <p role="alert" className="rounded-lg border border-[#FDA29B] bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318] dark:border-[#713D38] dark:bg-[#332522] dark:text-[#F2A7A0]">
              {errorMessage}
            </p>
          )}
          {successMessage && !errorMessage && (
            <p className="rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] px-4 py-3 text-sm text-[#067647] dark:border-[#315E45] dark:bg-[#1E3428] dark:text-[#91D0AE]">
              {successMessage}
            </p>
          )}
          {loading && <p className="text-sm text-[#667085] dark:text-[#AAB8B0]">Loading saved registration...</p>}
        </div>
      )}

      <div role="tablist" aria-label="PIBO registration steps" className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F1F3F5] p-1.5 dark:bg-[#1E2C25] sm:grid-cols-4">
        {PIBO_REGISTRATION_STEPS.map((step) => (
          <button
            key={step.id}
            type="button"
            role="tab"
            id={`pibo-tab-${step.id}`}
            aria-selected={activeStep === step.id}
            aria-controls="pibo-step-panel"
            aria-disabled={step.id !== "basic" && (!registrationId || loading)}
            disabled={step.id !== "basic" && (!registrationId || loading)}
            onClick={() => {
              setErrorMessage("");
              setSuccessMessage("");
              setActiveStep(step.id);
            }}
            className={`kj-focus-ring flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition sm:text-sm ${
              activeStep === step.id
                ? "bg-white text-[#E54816] shadow-sm dark:bg-[#26362E] dark:text-[#F2A17B]"
                : "text-[#667085] hover:bg-white/70 hover:text-[#344054] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#AAB8B0] dark:hover:bg-[#26362E]"
            }`}
          >
            {step.label}
            {((step.id === "basic" && savedSteps.basic)
              || (step.id === "address" && savedSteps.address)
              || (step.id === "documents" && savedSteps.documents)
              || (step.id === "consents" && savedSteps.consents)) && (
              <Icon name="check-circle" className="h-3.5 w-3.5 shrink-0 text-[#12B76A]" />
            )}
          </button>
        ))}
      </div>

      {!registrationId && (
        <p className="mb-4 text-xs text-[#667085] dark:text-[#AAB8B0]">
          Save Client Basic Info first to continue to the address and document steps.
        </p>
      )}

      {activeStep === "basic" ? (
        <form
          onSubmit={saveBasicInfo}
          role="tabpanel"
          id="pibo-step-panel"
          aria-labelledby="pibo-tab-basic"
          className="space-y-5"
        >
          <section className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(23,43,36,0.05)] sm:p-6">
            <SectionHeading icon="building">Company Details</SectionHeading>
            <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
              <FormField label="Client Legal Name" id="legalName" icon="building" required>
                <input
                  id="legalName"
                  name="legalName"
                  required
                  autoComplete="organization"
                  placeholder="Enter legal name"
                  value={basicInfo.legalName}
                  onChange={(event) => updateField("legalName", event.target.value)}
                  className={CONTROL_CLASS}
                />
              </FormField>
              <FormField label="Trade Name" id="tradeName" icon="text" required>
                <input
                  id="tradeName"
                  name="tradeName"
                  required
                  placeholder="Enter trade name"
                  value={basicInfo.tradeName}
                  onChange={(event) => updateField("tradeName", event.target.value)}
                  className={CONTROL_CLASS}
                />
              </FormField>
              <FormField label="Company Group Name" id="companyGroupName" icon="layers" required>
                <input
                  id="companyGroupName"
                  name="companyGroupName"
                  required
                  placeholder="Enter group name"
                  value={basicInfo.companyGroupName}
                  onChange={(event) => updateField("companyGroupName", event.target.value)}
                  className={CONTROL_CLASS}
                />
              </FormField>
              <FormField label="Company Type" id="companyType" icon="building">
                <select
                  id="companyType"
                  name="companyType"
                  value={basicInfo.companyType}
                  onChange={(event) => updateField("companyType", event.target.value)}
                  className={CONTROL_CLASS}
                >
                  <option value="">Select Company Type</option>
                  {PIBO_COMPANY_TYPES.map((companyType) => <option key={companyType}>{companyType}</option>)}
                </select>
              </FormField>
              <FormField label="Financial Year" id="financialYear" icon="calendar" required>
                <select
                  id="financialYear"
                  name="financialYear"
                  required
                  value={basicInfo.financialYear}
                  onChange={(event) => updateField("financialYear", event.target.value)}
                  className={CONTROL_CLASS}
                >
                  <option value="">Select Year</option>
                  {PIBO_FINANCIAL_YEARS.map((year) => <option key={year}>{year}</option>)}
                </select>
              </FormField>
              <FormField label="PIBO Category" id="piboCategory" icon="category">
                <select
                  id="piboCategory"
                  name="piboCategory"
                  value={basicInfo.piboCategory}
                  onChange={(event) => updateField("piboCategory", event.target.value)}
                  className={CONTROL_CLASS}
                >
                  {PIBO_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                </select>
              </FormField>
            </div>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(23,43,36,0.05)] sm:p-6">
            <SectionHeading icon="person">Authorised Person Details</SectionHeading>
            <div className="grid gap-x-5 gap-y-5 md:grid-cols-3">
              <FormField label="Name" id="authorisedName" icon="person" required>
                <input
                  id="authorisedName"
                  name="authorisedName"
                  required
                  autoComplete="name"
                  placeholder="Full Name"
                  value={basicInfo.authorisedName}
                  onChange={(event) => updateField("authorisedName", event.target.value)}
                  className={CONTROL_CLASS}
                />
              </FormField>
              <FormField label="Contact Number" id="authorisedPhone" icon="phone" required>
                <input
                  id="authorisedPhone"
                  name="authorisedPhone"
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  required
                  placeholder="10-digit number"
                  value={basicInfo.authorisedPhone}
                  onChange={(event) => updateField("authorisedPhone", event.target.value.replace(/\D/g, "").slice(0, 10))}
                  className={CONTROL_CLASS}
                />
              </FormField>
              <FormField label="Email" id="authorisedEmail" icon="email" required>
                <input
                  id="authorisedEmail"
                  name="authorisedEmail"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="Email Address"
                  value={basicInfo.authorisedEmail}
                  onChange={(event) => updateField("authorisedEmail", event.target.value)}
                  className={CONTROL_CLASS}
                />
              </FormField>
            </div>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(23,43,36,0.05)] sm:p-6">
            <SectionHeading icon="person">Coordinating Person Details</SectionHeading>
            <div className="grid gap-x-5 gap-y-5 md:grid-cols-3">
              <FormField label="Name" id="coordinatingName" icon="person">
                <input
                  id="coordinatingName"
                  name="coordinatingName"
                  autoComplete="name"
                  placeholder="Full Name"
                  value={basicInfo.coordinatingName}
                  onChange={(event) => updateField("coordinatingName", event.target.value)}
                  className={CONTROL_CLASS}
                />
              </FormField>
              <FormField label="Contact Number" id="coordinatingPhone" icon="phone">
                <input
                  id="coordinatingPhone"
                  name="coordinatingPhone"
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  placeholder="10-digit number"
                  value={basicInfo.coordinatingPhone}
                  onChange={(event) => updateField("coordinatingPhone", event.target.value.replace(/\D/g, "").slice(0, 10))}
                  className={CONTROL_CLASS}
                />
              </FormField>
              <FormField label="Email" id="coordinatingEmail" icon="email">
                <input
                  id="coordinatingEmail"
                  name="coordinatingEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="Email Address"
                  value={basicInfo.coordinatingEmail}
                  onChange={(event) => updateField("coordinatingEmail", event.target.value)}
                  className={CONTROL_CLASS}
                />
              </FormField>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || loading}
              className="kj-focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#276749] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1F553B] disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving client details..." : "Save & Continue to Company Address"}
              {!saving && <Icon name="arrow" className="h-4 w-4" />}
            </button>
          </div>
        </form>
      ) : activeStep === "address" ? (
        <div role="tabpanel" id="pibo-step-panel" aria-labelledby="pibo-tab-address">
          <PiboAddressStep
            value={address}
            onChange={setAddress}
            onSubmit={saveAddress}
            saving={saving}
          />
        </div>
      ) : activeStep === "documents" ? (
        <div role="tabpanel" id="pibo-step-panel" aria-labelledby="pibo-tab-documents">
          <PiboDocumentsStep
            value={documents}
            registrationId={registrationId}
            onChange={setDocuments}
            onSubmit={saveDocuments}
            onUpload={uploadDocument}
            saving={saving}
          />
        </div>
      ) : (
        <div role="tabpanel" id="pibo-step-panel" aria-labelledby="pibo-tab-consents">
          <PiboConsentsStep
            value={consents}
            registrationId={registrationId}
            onChange={setConsents}
            onUpload={uploadDocument}
            onSubmit={saveConsents}
            onPrevious={() => setActiveStep("documents")}
            saving={saving}
            submitted={submitted}
          />
        </div>
      )}
    </div>
  );
}
