import { Schema, model, models, type Model } from "mongoose";
import { UREP_YEARS, resolveUrepTargets, type UrepTarget } from "@/lib/urep-targets";
import { CATEGORY_OF_EPR_OPTIONS } from "@/config/product-compliance";

interface StoredUrepTarget extends UrepTarget {
  _id: string;
}

const schema = new Schema<StoredUrepTarget>({
  _id: { type: String, required: true },
  category: { type: String, enum: CATEGORY_OF_EPR_OPTIONS, required: true },
  year: { type: String, enum: UREP_YEARS, required: true },
  targetValue: { type: Number, min: 0, max: 100, required: true },
});

export const UrepTargetModel = (models.UrepTarget as Model<StoredUrepTarget> | undefined)
  ?? model<StoredUrepTarget>("UrepTarget", schema);

export async function loadUrepTargets(year?: string) {
  const years = year === undefined ? UREP_YEARS : UREP_YEARS.filter((option) => option === year);
  if (!years.length) return [];
  const records = await UrepTargetModel.find({ year: { $in: years } }).lean();
  return resolveUrepTargets(records, years);
}
