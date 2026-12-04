import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

// Tolerant text field: converts undefined / null to an empty string,
// so legacy rows that pre-date newer columns can still be saved.
const text = (maximum: number) =>
  z.preprocess((value) => (value === undefined || value === null ? "" : value), z.string().trim().max(maximum));

const pcrContentRowSchema = z.object({
  id: z.string().min(1).max(100),
  dateOfInvoice: text(40),
  purchaseQty: text(40),
  uom: text(40),
  perPieceWeight: text(40),
  ppwUom: text(20),
  recycledPercent: text(40),
  recycledRate: text(40),
  virginRate: text(40),
  virginQty: text(40),
  virginQtyAmount: text(40),
});

const payloadSchema = z.object({ rows: z.array(pcrContentRowSchema).max(500) });

type RouteContext = { params: Promise<{ registrationId: string; plantId: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to save PCR content details." }, { status: 401 });
  if (!hasPermission(session.permissions, "audits.manage")) {
    return NextResponse.json({ error: "You do not have permission to update audit details." }, { status: 403 });
  }

  const { registrationId, plantId } = await params;
  if (!isValidObjectId(registrationId) || !plantId) {
    return NextResponse.json({ error: "This audit record could not be found." }, { status: 404 });
  }

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the PCR rows and try again." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOne({ _id: registrationId, ...clientVisibilityFilter(session.role, session.sub) });
    const plantExists = registration?.consents
      && [...registration.consents.cteDetails, ...registration.consents.ctoDetails].some((plant) => plant.id === plantId);
    if (!registration || !plantExists) {
      return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });
    }

    await PiboRegistration.collection.updateOne(
      { _id: registration._id, ...clientVisibilityFilter(session.role, session.sub) },
      {
        $set: {
          [`pcrContent.${plantId}`]: parsed.data.rows,
          updatedAt: new Date(),
        },
      },
    );

    return NextResponse.json({ ok: true, rows: parsed.data.rows });
  } catch (error) {
    console.error("PCR content save failed:", error);
    return NextResponse.json({ error: "We could not save the PCR content details." }, { status: 500 });
  }
}
