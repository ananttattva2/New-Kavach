export function supplierNameMatches(value: unknown, supplierName: string) {
  const target = supplierName.trim().toLowerCase();
  return Boolean(
    target
    && typeof value === "string"
    && value.trim().toLowerCase() === target,
  );
}

export function supplierPlantIds(
  productCompliance: Record<string, unknown> | null | undefined,
  supplierName: string,
) {
  if (!supplierName.trim() || !productCompliance) return [];

  return Object.entries(productCompliance)
    .filter(([, rows]) =>
      Array.isArray(rows)
      && rows.some((row) => supplierNameMatches(
        row && typeof row === "object" ? (row as { supplierName?: unknown }).supplierName : undefined,
        supplierName,
      )),
    )
    .map(([plantId]) => plantId);
}
