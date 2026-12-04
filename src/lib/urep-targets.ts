import { CATEGORY_OF_EPR_OPTIONS } from "@/config/product-compliance";

export const UREP_YEARS = ["2023-24", "2024-25", "2025-26", "2026-27", "2027-28", "2028-29", "2029-30"] as const;
export type UrepYear = (typeof UREP_YEARS)[number];
export type UrepCategory = (typeof CATEGORY_OF_EPR_OPTIONS)[number];

export interface UrepTarget {
  category: UrepCategory;
  year: UrepYear;
  targetValue: number;
}

const defaults: Partial<Record<UrepYear, readonly number[]>> = {
  "2025-26": [30, 10, 5],
  "2026-27": [40, 10, 5],
  "2027-28": [50, 20, 10],
  "2028-29": [60, 20, 10],
};

export function normalizeUrepTarget(value: unknown): number {
  if (typeof value !== "string" && typeof value !== "number") return 0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.min(100, Math.max(0, numeric)) : 0;
}

export function resolveUrepTargets(overrides: readonly UrepTarget[] = [], years: readonly UrepYear[] = UREP_YEARS): UrepTarget[] {
  const values = new Map(overrides.map(({ category, year, targetValue }) => [`${year}:${category}`, normalizeUrepTarget(targetValue)]));
  return years.flatMap((year) => CATEGORY_OF_EPR_OPTIONS.map((category, index) => ({
    category,
    year,
    targetValue: values.get(`${year}:${category}`) ?? defaults[year]?.[index] ?? 0,
  })));
}

export function calculateUrepQuantities(purchases: Iterable<readonly [string, number]>, targets: readonly UrepTarget[], year: string) {
  const percentages = new Map<string, number>(targets.filter((row) => row.year === year).map((row) => [row.category, row.targetValue]));
  if (!percentages.size) return null;

  let recycled = 0;
  let virgin = 0;
  for (const [category, purchase] of purchases) {
    if (purchase === 0) continue;
    const percentage = percentages.get(category);
    if (percentage === undefined) return null;
    const recycledQuantity = purchase * (percentage / 100);
    recycled += recycledQuantity;
    virgin += purchase - recycledQuantity;
  }
  return { recycled, virgin };
}
