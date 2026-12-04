import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { normalizeCompanyName } from "@/lib/company-identity";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

// Tolerant text field: converts undefined / null to an empty string so
// legacy rows that pre-date newer columns can still be saved.
const text = (maximum: number) =>
  z.preprocess((value) => (value === undefined || value === null ? "" : value), z.string().trim().max(maximum));

const supplierCtoRowSchema = z.object({
  id: z.string().min(1).max(100),
  sourceSupplierId: z.string().max(100),
  registrationStatus: z.enum(["Approved", "In Progress", "Pending"]),
  ctoAvailability: z.enum(["Available", "Not Available"]),
  ctoPlantNo: text(80),
  ctoPlantName: text(160),
  ctoStartDate: text(30),
  ctoValidUpto: text(30),
  ctoFileId: text(40),
  ctoFileName: text(180),
});

const payloadSchema = z.object({ rows: z.array(supplierCtoRowSchema).max(500) });

type RouteContext = { params: Promise<{ registrationId: string; plantId: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to save supplier CTO details." }, { status: 401 });
  if (!hasPermission(session.permissions, "audits.manage")) {
    return NextResponse.json({ error: "You do not have permission to update audit details." }, { status: 403 });
  }

  const { registrationId, plantId } = await params;
  if (!isValidObjectId(registrationId) || !plantId) {
    return NextResponse.json({ error: "This audit record could not be found." }, { status: 404 });
  }

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the supplier CTO rows and try again." }, { status: 400 });
  }
  const rowIds = parsed.data.rows.map((row) => row.id);
  if (new Set(rowIds).size !== rowIds.length) {
    return NextResponse.json({ error: "Supplier CTO rows must have unique IDs." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOne({ _id: registrationId, ...clientVisibilityFilter(session.role, session.sub) });
    const plantExists = registration?.consents
      && [...registration.consents.cteDetails, ...registration.consents.ctoDetails].some((plant) => plant.id === plantId);
    if (!registration || !plantExists) {
      return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });
    }

    // Validate that every referenced supplier exists in this plant.
    const supplierDetails = registration.supplierDetails?.[plantId] ?? [];
    const supplierIds = new Set(supplierDetails.map((row) => row.id));
    if (parsed.data.rows.some((row) => row.sourceSupplierId && !supplierIds.has(row.sourceSupplierId))) {
      return NextResponse.json({ error: "A CTO row references a supplier that is not part of this plant audit." }, { status: 400 });
    }

    const supplierById = new Map(supplierDetails.map((row) => [row.id, row]));
    const productById = new Map((registration.productCompliance?.[plantId] ?? []).map((row) => [row.id, row]));
    const seenSupplierIdentities = new Set<string>();
    for (const row of parsed.data.rows) {
      const supplier = supplierById.get(row.sourceSupplierId);
      const product = supplier ? productById.get(supplier.sourceComponentId) : undefined;
      const normalizedName = normalizeCompanyName(product?.supplierName ?? "");
      const normalizedCode = (product?.supplierCode ?? "").trim().toUpperCase().replace(/\s+/g, "");
      const identity = normalizedName ? `name:${normalizedName}` : normalizedCode ? `code:${normalizedCode}` : `row:${row.sourceSupplierId}`;
      if (seenSupplierIdentities.has(identity)) {
        return NextResponse.json({ error: "Supplier CTO must contain only one row for each unique supplier." }, { status: 400 });
      }
      seenSupplierIdentities.add(identity);
    }

    await PiboRegistration.collection.updateOne(
      { _id: registration._id, ...clientVisibilityFilter(session.role, session.sub) },
      {
        $set: {
          [`supplierCto.${plantId}`]: parsed.data.rows,
          updatedAt: new Date(),
        },
      },
    );

    return NextResponse.json({ ok: true, rows: parsed.data.rows });
  } catch (error) {
    console.error("Supplier CTO save failed:", error);
    return NextResponse.json({ error: "We could not save the supplier CTO details." }, { status: 500 });
  }
}
