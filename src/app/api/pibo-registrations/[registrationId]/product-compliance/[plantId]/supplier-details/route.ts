import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { supplierNameMatches } from "@/lib/supplier-scoping";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

const text = (maximum: number) => z.string().trim().max(maximum);

const supplierDetailRowSchema = z.object({
  id: z.string().min(1).max(100),
  sourceComponentId: z.string().max(100),
  supplierStatus: z.enum(["Registered", "Unregistered"]),
  foodGrade: z.enum(["Yes", "No"]),
  eprCertificateNumber: text(120),
  fssaiLicenseNumber: text(100),
  fssaiValidUpto: text(30),
});

const payloadSchema = z.object({ rows: z.array(supplierDetailRowSchema).max(500) });

type RouteContext = { params: Promise<{ registrationId: string; plantId: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to save supplier details." }, { status: 401 });
  const isSupplier = session.role === "Supplier";
  if (!hasPermission(session.permissions, "audits.manage") && !(isSupplier && hasPermission(session.permissions, "audits.view"))) {
    return NextResponse.json({ error: "You do not have permission to update audit details." }, { status: 403 });
  }

  const { registrationId, plantId } = await params;
  if (!isValidObjectId(registrationId) || !plantId) {
    return NextResponse.json({ error: "This audit record could not be found." }, { status: 404 });
  }

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the supplier rows and try again." }, { status: 400 });
  }
  const rowIds = parsed.data.rows.map((row) => row.id);
  if (new Set(rowIds).size !== rowIds.length) {
    return NextResponse.json({ error: "Supplier rows must have unique IDs." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const registration = isSupplier
      ? await PiboRegistration.findOne({
          _id: registrationId,
          $or: [
            { wasteModule: "plastic-waste" as const },
            { wasteModule: { $exists: false } },
            { wasteModule: null },
          ],
        })
      : await PiboRegistration.findOne({ _id: registrationId, ...clientVisibilityFilter(session.role, session.sub) });
    const plantExists = registration?.consents
      && [...registration.consents.cteDetails, ...registration.consents.ctoDetails].some((plant) => plant.id === plantId);
    if (!registration || !plantExists) {
      return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });
    }
    const writeFilter = isSupplier
      ? { _id: registration._id }
      : { _id: registration._id, ...clientVisibilityFilter(session.role, session.sub) };

    if (isSupplier) {
      const allowedSourceIds = new Set(
        (registration.productCompliance?.[plantId] ?? [])
          .filter((row) => supplierNameMatches(row.supplierName, session.supplierName ?? ""))
          .map((row) => row.id),
      );
      if (!allowedSourceIds.size) {
        return NextResponse.json({ error: "No supplier rows are assigned to this supplier." }, { status: 404 });
      }
      if (parsed.data.rows.some((row) => !allowedSourceIds.has(row.sourceComponentId))) {
        return NextResponse.json({ error: "You can only update supplier details for your assigned products." }, { status: 403 });
      }

      const existingRows = registration.supplierDetails?.[plantId] ?? [];
      const nextRows = [...existingRows];
      for (const update of parsed.data.rows) {
        const existingIndex = nextRows.findIndex((row) => row.id === update.id);
        if (existingIndex >= 0) {
          const existing = nextRows[existingIndex];
          if (existing.sourceComponentId !== update.sourceComponentId) {
            return NextResponse.json({ error: "A supplier row cannot be reassigned to another component." }, { status: 400 });
          }
          nextRows[existingIndex] = {
            ...existing,
            supplierStatus: update.supplierStatus,
            foodGrade: update.foodGrade,
            eprCertificateNumber: update.supplierStatus === "Registered" ? update.eprCertificateNumber : "",
            fssaiLicenseNumber: update.foodGrade === "Yes" ? update.fssaiLicenseNumber : "",
            fssaiValidUpto: update.foodGrade === "Yes" ? update.fssaiValidUpto : "",
          };
          continue;
        }

        if (
          update.id !== update.sourceComponentId
          || nextRows.some((row) => row.sourceComponentId === update.sourceComponentId)
        ) {
          return NextResponse.json({ error: "A new supplier row can only be created for a component without supplier details." }, { status: 400 });
        }
        nextRows.push({
          ...update,
          eprCertificateNumber: update.supplierStatus === "Registered" ? update.eprCertificateNumber : "",
          fssaiLicenseNumber: update.foodGrade === "Yes" ? update.fssaiLicenseNumber : "",
          fssaiValidUpto: update.foodGrade === "Yes" ? update.fssaiValidUpto : "",
        });
      }

      await PiboRegistration.collection.updateOne(
        writeFilter,
        { $set: { [`supplierDetails.${plantId}`]: nextRows, updatedAt: new Date() } },
      );

      return NextResponse.json({ ok: true, rows: parsed.data.rows });
    }

    const sourceIds = new Set([
      ...(registration.productCompliance?.[plantId] ?? []).map((row) => row.id),
      ...(registration.componentDetails?.[plantId] ?? []).map((row) => row.id),
    ]);
    if (parsed.data.rows.some((row) => row.sourceComponentId && !sourceIds.has(row.sourceComponentId))) {
      return NextResponse.json({ error: "A supplier row references a component that is not part of this plant audit." }, { status: 400 });
    }

    const rows = parsed.data.rows.map((row) => ({
      ...row,
      eprCertificateNumber: row.supplierStatus === "Registered" ? row.eprCertificateNumber : "",
      fssaiLicenseNumber: row.foodGrade === "Yes" ? row.fssaiLicenseNumber : "",
      fssaiValidUpto: row.foodGrade === "Yes" ? row.fssaiValidUpto : "",
    }));

    await PiboRegistration.collection.updateOne(
      writeFilter,
      {
        $set: {
          [`supplierDetails.${plantId}`]: rows,
          updatedAt: new Date(),
        },
      },
    );

    return NextResponse.json({ ok: true, rows });
  } catch (error) {
    console.error("Supplier details save failed:", error);
    return NextResponse.json({ error: "We could not save the supplier details." }, { status: 500 });
  }
}
