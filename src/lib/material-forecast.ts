export type PriceBasis = { quantity: number; amount: number };
export type MaterialPrices = { recycled: PriceBasis; virgin: PriceBasis };

export interface ForecastCategory {
  name: string;
  purchased: number;
  recycled: number;
  targetPercent: number | null;
  prices: MaterialPrices;
}

export const emptyPrices = (): MaterialPrices => ({
  recycled: { quantity: 0, amount: 0 }, virgin: { quantity: 0, amount: 0 },
});

export function weightedPrice(basis: PriceBasis) {
  return basis.quantity > 0 ? basis.amount / basis.quantity : null;
}

export function forecastCategory(category: ForecastCategory, planned: number, fallback: MaterialPrices) {
  const remaining = Math.max(0, planned - category.purchased);
  const target = category.targetPercent === null ? null : planned * category.targetPercent / 100;
  const gap = target === null ? null : Math.max(0, target - category.recycled);
  const recycled = gap === null ? null : Math.min(remaining, gap);
  return {
    remaining,
    recycled,
    virgin: recycled === null ? null : remaining - recycled,
    shortfall: gap === null ? null : Math.max(0, gap - remaining),
    recycledRate: weightedPrice(category.prices.recycled) ?? weightedPrice(fallback.recycled),
    virginRate: weightedPrice(category.prices.virgin) ?? weightedPrice(fallback.virgin),
  };
}

export function scenarioSpend(
  rows: ReturnType<typeof forecastCategory>[],
  recycledChange = 0,
  virginChange = 0,
) {
  let spend = 0;
  for (const row of rows) {
    if (!row.remaining) continue;
    if (row.recycled === null || row.virgin === null) return null;
    if ((row.recycled > 0 && row.recycledRate === null) || (row.virgin > 0 && row.virginRate === null)) return null;
    spend += row.recycled * (row.recycledRate ?? 0) * (1 + recycledChange / 100)
      + row.virgin * (row.virginRate ?? 0) * (1 + virginChange / 100);
  }
  return spend;
}
