import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { supplierNameMatches } from "@/lib/supplier-scoping";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";

const text = (maximum: number) => z.string().trim().max(maximum);

const componentDetailRowSchema = z.object({
  id: z.string().min(1).max(100),
  importedFromExcel: z.literal(true).optional(),
  componentCode: text(100),
  componentDescription: text(300),
  polymerType: text(60),
  componentPolymer: text(100),
  polymerCode: text(60),
  categoryOfEpr: text(100),
  categoryIiType: text(100),
  containerCapacity: text(100),
  monolayerMultilayer: text(60),
  thicknessMicron: text(60),
});

const payloadSchema = z.union([
  z.object({ action: z.literal("delete-excel-imports") }),
  z.object({ rows: z.array(componentDetailRowSchema).max(500) }),
]);

type RouteContext = { params: Promise<{ registrationId: string; plantId: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to save component details." }, { status: 401 });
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
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the component rows and try again." }, { status: 400 });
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

    if ("action" in parsed.data) {
      if (isSupplier) return NextResponse.json({ error: "Only audit editors can delete Excel imports." }, { status: 403 });
      const field = `componentDetails.${plantId}`;
      const updated = await PiboRegistration.collection.findOneAndUpdate(
        writeFilter,
        [{ $set: {
          [field]: { $filter: {
            input: { $ifNull: [`$${field}`, []] },
            as: "row",
            cond: { $ne: [{ $ifNull: ["$$row.importedFromExcel", false] }, true] },
          } },
          updatedAt: new Date(),
        } }],
        { returnDocument: "after", projection: { [field]: 1 } },
      );
      if (!updated) return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });
      return NextResponse.json({ ok: true, rows: updated.componentDetails?.[plantId] ?? [] });
    }

    if (isSupplier) {
      const allowedRowIds = new Set(
        (registration.productCompliance?.[plantId] ?? [])
          .filter((row) => supplierNameMatches(row.supplierName, session.supplierName ?? ""))
          .map((row) => row.id),
      );
      const rowIds = parsed.data.rows.map((row) => row.id);
      if (!allowedRowIds.size) {
        return NextResponse.json({ error: "No component rows are assigned to this supplier." }, { status: 404 });
      }
      if (new Set(rowIds).size !== rowIds.length) {
        return NextResponse.json({ error: "Component rows must have unique IDs." }, { status: 400 });
      }
      if (rowIds.some((id) => !allowedRowIds.has(id))) {
        return NextResponse.json({ error: "You can only update component details for your assigned products." }, { status: 403 });
      }

      const existingRows = registration.componentDetails?.[plantId] ?? [];
      const pendingUpdates = new Map(parsed.data.rows.map((row) => [row.id, row]));
      const rows = existingRows.map((existing) => {
        const update = pendingUpdates.get(existing.id);
        if (!update) return existing;
        pendingUpdates.delete(existing.id);
        return {
          ...existing,
          polymerType: update.polymerType,
          polymerCode: update.polymerCode,
          categoryOfEpr: update.categoryOfEpr,
          categoryIiType: update.categoryOfEpr === "Category II" ? update.categoryIiType : "",
          containerCapacity: update.categoryOfEpr === "Category I" ? update.containerCapacity : "",
          monolayerMultilayer: update.monolayerMultilayer,
          thicknessMicron: update.thicknessMicron,
        };
      });

      for (const update of pendingUpdates.values()) {
        rows.push({
          id: update.id,
          componentCode: "",
          componentDescription: "",
          polymerType: update.polymerType,
          componentPolymer: "",
          polymerCode: update.polymerCode,
          categoryOfEpr: update.categoryOfEpr,
          categoryIiType: update.categoryOfEpr === "Category II" ? update.categoryIiType : "",
          containerCapacity: update.categoryOfEpr === "Category I" ? update.containerCapacity : "",
          monolayerMultilayer: update.monolayerMultilayer,
          thicknessMicron: update.thicknessMicron,
        });
      }

      await PiboRegistration.collection.updateOne(
        writeFilter,
        { $set: { [`componentDetails.${plantId}`]: rows, updatedAt: new Date() } },
      );

      return NextResponse.json({ ok: true, rows: parsed.data.rows });
    }

    await PiboRegistration.collection.updateOne(
      writeFilter,
      {
        $set: {
          [`componentDetails.${plantId}`]: parsed.data.rows,
          updatedAt: new Date(),
        },
      },
    );

    return NextResponse.json({ ok: true, rows: parsed.data.rows });
  } catch (error) {
    console.error("Component details save failed:", error);
    return NextResponse.json({ error: "We could not save the component details." }, { status: 500 });
  }
}
