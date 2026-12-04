import type { PcrContentRow } from "@/config/product-compliance";

const COUNT_BASED_UOMS = new Set(["Nos", "Pcs", "Units", "Roll"]);

const num = (value: string) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

// Monthly purchase MT is derived from Purchase Qty, UOM, Per Piece Weight and PPW UOM.
//   - KG  â†’ Purchase Qty / 1000
//   - MT  â†’ Purchase Qty
//   - count units (Nos/Pcs/Units/Roll) â†’ (Purchase Qty Ã— Per Piece Weight) converted to MT
//   - Not Applicable â†’ 0
export function calcMonthlyPurchaseMT(row: PcrContentRow): number {
  const qty = num(row.purchaseQty);
  if (!qty) return 0;
  if (row.uom === "KG") return qty / 1000;
  if (row.uom === "MT") return qty;
  if (COUNT_BASED_UOMS.has(row.uom)) {
    const ppw = num(row.perPieceWeight);
    const totalInPpwUnit = qty * ppw;
    const totalKg = row.ppwUom === "GM" ? totalInPpwUnit / 1000 : totalInPpwUnit;
    return totalKg / 1000;
  }
  return 0;
}

export function calcRecycledQty(row: PcrContentRow): number {
  return calcMonthlyPurchaseMT(row) * num(row.recycledPercent);
}

export function calcRecycledQrtAmount(row: PcrContentRow): number {
  return calcRecycledQty(row) * num(row.recycledRate);
}

export function calcVirginQty(row: PcrContentRow): number {
  return calcMonthlyPurchaseMT(row) - calcRecycledQty(row);
}

export function calcVirginQtyAmount(row: PcrContentRow): number {
  return calcVirginQty(row) * num(row.virginRate);
}
