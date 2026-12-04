import { NextResponse } from "next/server";
import { z } from "zod";
import { WASTE_MODULE_IDS } from "@/config/dashboard";
import { connectToDatabase } from "@/lib/mongodb";
import { piboBasicInfoSchema } from "@/lib/pibo-registration-validation";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { isDuplicateKeyError, normalizeCompanyName } from "@/lib/company-identity";
import PiboRegistration from "@/models/PiboRegistration";

const createRegistrationSchema = z.object({
  basicInfo: piboBasicInfoSchema,
  wasteModule: z.enum(WASTE_MODULE_IDS).optional(),
  entityId: z.string().trim().min(1).max(64).optional(),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to save this registration." }, { status: 401 });
  }
  if (!hasPermission(session.permissions, "clients.manage")) {
    return NextResponse.json({ error: "You do not have permission to create client registrations." }, { status: 403 });
  }

  const parsed = createRegistrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the client details and try again." },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const wasteModule = parsed.data.wasteModule ?? "plastic-waste";
    const companyKey = normalizeCompanyName(parsed.data.basicInfo.legalName);
    const existingCompanies = await PiboRegistration.find({
      ...clientVisibilityFilter(session.role, session.sub),
      $or: [
        { wasteModule },
        { wasteModule: { $exists: false } },
        { wasteModule: null },
      ],
    }).select("companyKey basicInfo.legalName").lean();
    const duplicate = existingCompanies.some((registration) =>
      registration.companyKey === companyKey
      || normalizeCompanyName(registration.basicInfo.legalName) === companyKey,
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "A client with this company legal name already exists in Plastic Waste." },
        { status: 409 },
      );
    }

    const registration = await PiboRegistration.create({
      createdBy: session.sub,
      companyKey,
      wasteModule,
      entityId: parsed.data.entityId ?? "pibo",
      basicInfo: parsed.data.basicInfo,
      address: null,
      documents: { certificates: [], msmeDetails: [] },
      consents: null,
      status: "draft",
      submittedAt: null,
      savedSteps: { basic: true, address: false, documents: false, consents: false },
    });

    return NextResponse.json({ registrationId: registration.id }, { status: 201 });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        { error: "A client with this company legal name already exists in Plastic Waste." },
        { status: 409 },
      );
    }
    console.error("PIBO registration creation failed:", error);
    return NextResponse.json(
      { error: "We could not save the client details. Please try again." },
      { status: 500 },
    );
  }
}
