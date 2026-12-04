import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

// Tolerant text field: converts undefined / null to an empty string so
// legacy rows that pre-date newer columns can still be saved.
const text = (maximum: number) =>
  z.preprocess((value) => (value === undefined || value === null ? "" : value), z.string().trim().max(maximum));

const fgSkuAuditRowSchema = z.object({
  id: z.string().min(1).max(100),
  sourceComponentId: z.string().max(100),
  componentCompliance: z.enum(["Compliant", "Non-Compliant"]),
  auditorRemarks: text(2000),
  additionalDocumentFileId: text(60),
  additionalDocumentFileName: text(200),
  managerRemarks: text(2000),
});

const skuExtraSchema = z.object({
  additionalDocumentFileId: text(60),
  additionalDocumentFileName: text(200),
  additionalDocumentFileKey: text(200),
  managerRemarks: text(2000),
});

const payloadSchema = z.object({
  componentRows: z.array(fgSkuAuditRowSchema).max(1000),
  skuExtras: z.record(z.string().max(120), skuExtraSchema),
});

type RouteContext = { params: Promise<{ registrationId: string; plantId: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to save FG / SKU audit remarks." }, { status: 401 });
  if (session.role !== "Manager" && !hasPermission(session.permissions, "audits.manage")) {
    return NextResponse.json({ error: "You do not have permission to update audit details." }, { status: 403 });
  }

  const { registrationId, plantId } = await params;
  if (!isValidObjectId(registrationId) || !plantId) {
    return NextResponse.json({ error: "This audit record could not be found." }, { status: 404 });
  }

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the FG / SKU audit remarks and try again." }, { status: 400 });
  }

  const rowIds = parsed.data.componentRows.map((row) => row.id);
  if (new Set(rowIds).size !== rowIds.length) {
    return NextResponse.json({ error: "FG / SKU audit rows must have unique IDs." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOne({ _id: registrationId, ...clientVisibilityFilter(session.role, session.sub) });
    const plantExists = registration?.consents
      && [...registration.consents.cteDetails, ...registration.consents.ctoDetails].some((plant) => plant.id === plantId);
    if (!registration || !plantExists) {
      return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });
    }

    // Validate that every referenced component exists in this plant.
    const componentIds = new Set((registration.productCompliance?.[plantId] ?? []).map((row) => row.id));
    if (parsed.data.componentRows.some((row) => row.sourceComponentId && !componentIds.has(row.sourceComponentId))) {
      return NextResponse.json({ error: "An audit remark references a component that is not part of this plant audit." }, { status: 400 });
    }

    const existingAudit = registration.fgSkuAudit?.[plantId];
    const auditData = session.role === "Manager"
      ? parsed.data
      : {
          componentRows: parsed.data.componentRows.map((row) => ({
            ...row,
            managerRemarks: existingAudit?.componentRows.find((saved) => saved.sourceComponentId === row.sourceComponentId)?.managerRemarks ?? "",
          })),
          skuExtras: Object.fromEntries(
            Array.from(new Set([
              ...Object.keys(existingAudit?.skuExtras ?? {}),
              ...Object.keys(parsed.data.skuExtras),
            ])).map((fgCode) => [
              fgCode,
              {
                ...(existingAudit?.skuExtras[fgCode] ?? {}),
                ...(parsed.data.skuExtras[fgCode] ?? {}),
                managerRemarks: existingAudit?.skuExtras[fgCode]?.managerRemarks ?? "",
              },
            ]),
          ),
        };

    await PiboRegistration.collection.updateOne(
      { _id: registration._id, ...clientVisibilityFilter(session.role, session.sub) },
      {
        $set: {
          [`fgSkuAudit.${plantId}`]: auditData,
          updatedAt: new Date(),
        },
      },
    );

    return NextResponse.json({ ok: true, ...auditData });
  } catch (error) {
    console.error("FG / SKU audit remarks save failed:", error);
    return NextResponse.json({ error: "We could not save the FG / SKU audit remarks." }, { status: 500 });
  }
}
