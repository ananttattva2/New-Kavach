import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";
import PiboRegistrationFile from "@/models/PiboRegistrationFile";

const text = (maximum: number) => z.string().trim().max(maximum);
const finishedGoodRowSchema = z.object({
  id: z.string().min(1).max(100),
  systemCode: text(80),
  fgCode: text(100),
  fgDescription: text(300),
  skuPackQuantity: text(50),
  skuUom: text(30),
  productImageFileId: text(40),
  productImageName: text(180),
  generateComponentCode: z.enum(["Yes", "No"]),
  componentCode: text(100),
  componentDescription: text(300),
  componentImageFileId: text(40),
  componentImageName: text(180),
  packagingType: text(100),
  industryCategory: text(100),
  generateSupplierCode: z.enum(["Yes", "No"]),
  supplierCode: text(100),
  supplierName: text(200),
  supplierState: text(100),
  supplierType: text(100),
  supplierCategory: text(100),
});
const payloadSchema = z.object({
  rows: z.array(finishedGoodRowSchema).max(500),
  clearUploads: z.boolean().optional(),
}).refine(({ rows, clearUploads }) => !clearUploads || rows.length === 0, "Clear the finished-good rows before clearing their uploads.");
type RouteContext = { params: Promise<{ registrationId: string; plantId: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to save product compliance details." }, { status: 401 });
  if (!hasPermission(session.permissions, "audits.manage")) {
    return NextResponse.json({ error: "You do not have permission to update audit details." }, { status: 403 });
  }

  const { registrationId, plantId } = await params;
  if (!isValidObjectId(registrationId) || !plantId) {
    return NextResponse.json({ error: "This audit record could not be found." }, { status: 404 });
  }
  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the product rows and try again." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOne({ _id: registrationId, ...clientVisibilityFilter(session.role, session.sub) });
    const plantExists = registration?.consents && [...registration.consents.cteDetails, ...registration.consents.ctoDetails]
      .some((plant) => plant.id === plantId);
    if (!registration || !plantExists) {
      return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });
    }

    const systemCodes = new Set<string>();
    const supplierCodesByName = new Map<string, string>();
    const fileReferences: Array<{ fileId: string; documentKey: string }> = [];
    for (const row of parsed.data.rows) {
      if (!row.systemCode || systemCodes.has(row.systemCode.toLowerCase())) {
        return NextResponse.json({ error: "Every row must have a unique system code." }, { status: 400 });
      }
      systemCodes.add(row.systemCode.toLowerCase());
      if (row.generateSupplierCode === "No" && row.supplierName.trim()) {
        const supplierKey = row.supplierName.trim().toLowerCase().replace(/\s+/g, " ");
        const existingCode = supplierCodesByName.get(supplierKey);
        if (existingCode && existingCode !== row.supplierCode) {
          return NextResponse.json({ error: `Supplier ${row.supplierName} must use the same supplier code on every row.` }, { status: 400 });
        }
        supplierCodesByName.set(supplierKey, row.supplierCode);
      }
      if (row.productImageFileId) {
        if (!isValidObjectId(row.productImageFileId)) {
          return NextResponse.json({ error: "One of the product attachments is invalid." }, { status: 400 });
        }
        fileReferences.push({
          fileId: row.productImageFileId,
          documentKey: `product-compliance:${plantId}:product-${row.id}`,
        });
      }
      if (row.componentImageFileId) {
        if (!isValidObjectId(row.componentImageFileId)) {
          return NextResponse.json({ error: "One of the component attachments is invalid." }, { status: 400 });
        }
        fileReferences.push({
          fileId: row.componentImageFileId,
          documentKey: `product-compliance:${plantId}:component-${row.id}`,
        });
      }
    }

    const referencedIds = [...new Set(fileReferences.map((reference) => reference.fileId))];
    const files = referencedIds.length
      ? await PiboRegistrationFile.find({
          _id: { $in: referencedIds },
          registrationId: registration._id,
          ...clientVisibilityFilter(session.role, session.sub),
        }).select("_id documentKey").lean()
      : [];
    const ownedFiles = new Map(files.map((file) => [String(file._id), file.documentKey]));
    if (fileReferences.some((reference) => ownedFiles.get(reference.fileId) !== reference.documentKey)) {
      return NextResponse.json({ error: "One of the uploaded attachments is unavailable. Upload it again." }, { status: 400 });
    }

    // Use the native collection update so a stale development-time Mongoose schema
    // can never acknowledge the request while silently stripping productCompliance.
    await PiboRegistration.collection.updateOne(
      { _id: registration._id, ...clientVisibilityFilter(session.role, session.sub) },
      {
        $set: {
          [`productCompliance.${plantId}`]: parsed.data.rows,
          ...(parsed.data.clearUploads ? { [`productComplianceImports.${plantId}`]: [] } : {}),
          updatedAt: new Date(),
        },
      },
    );
    const escapedPlantId = plantId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    await PiboRegistrationFile.deleteMany({
      registrationId: registration._id,
      ...clientVisibilityFilter(session.role, session.sub),
      documentKey: { $regex: `^product-compliance:${escapedPlantId}:(product|component${parsed.data.clearUploads ? "|excel" : ""})-` },
      ...(referencedIds.length ? { _id: { $nin: referencedIds } } : {}),
    });
    return NextResponse.json({ ok: true, rows: parsed.data.rows });
  } catch (error) {
    console.error("Product compliance save failed:", error);
    return NextResponse.json({ error: "We could not save the product compliance details." }, { status: 500 });
  }
}
