import { NextResponse } from "next/server";
import { z } from "zod";
import { CATEGORY_OF_EPR_OPTIONS } from "@/config/product-compliance";
import { getSession } from "@/lib/auth";
import { isDuplicateKeyError } from "@/lib/company-identity";
import { connectToDatabase } from "@/lib/mongodb";
import { canEditUrepTargets } from "@/lib/permissions";
import { normalizeUrepTarget, UREP_YEARS } from "@/lib/urep-targets";
import { UrepTargetModel } from "@/models/UrepTarget";

const payload = z.object({
  category: z.enum(CATEGORY_OF_EPR_OPTIONS),
  year: z.enum(UREP_YEARS),
  targetValue: z.unknown().optional(),
});

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to update UREP targets." }, { status: 401 });
  if (!canEditUrepTargets(session.role, session.permissions)) {
    return NextResponse.json({ error: "You do not have permission to edit UREP targets." }, { status: 403 });
  }

  const parsed = payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Select a valid category and financial year." }, { status: 400 });

  const { category, year } = parsed.data;
  const targetValue = normalizeUrepTarget(parsed.data.targetValue);
  const filter = { _id: `${year}:${category}` };
  const update = { $set: { category, year, targetValue } };
  try {
    await connectToDatabase();
    try {
      await UrepTargetModel.updateOne(filter, update, { upsert: true, runValidators: true });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      await UrepTargetModel.updateOne(filter, update, { runValidators: true });
    }
    return NextResponse.json({ category, year, targetValue });
  } catch (error) {
    console.error("UREP target save failed:", error);
    return NextResponse.json({ error: "The target could not be saved. Try again." }, { status: 500 });
  }
}
