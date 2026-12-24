import "server-only";
import { db } from "./db";
import { DEFAULT_PRICING, type PricingConfig, type SupplyLite } from "./pricing";

/** Chaves na tabela Setting (separadas das configurações da loja). */
export const PRICING_KEYS = {
  hourlyCents: "pricing.hourlyCents",
  cardFeePct: "pricing.cardFeePct",
  pixDiscountPct: "pricing.pixDiscountPct",
  targetMarginPct: "pricing.targetMarginPct",
  roundUp: "pricing.roundUp",
} as const satisfies Record<keyof PricingConfig, string>;

export async function getPricingConfig(): Promise<PricingConfig> {
  const rows = await db.setting.findMany({ where: { key: { in: Object.values(PRICING_KEYS) } } });
  const get = (k: keyof PricingConfig) => rows.find((r) => r.key === PRICING_KEYS[k])?.value;
  const num = (k: keyof PricingConfig, fallback: number) => {
    const v = Number(get(k));
    return get(k) != null && Number.isFinite(v) ? v : fallback;
  };
  return {
    hourlyCents: num("hourlyCents", DEFAULT_PRICING.hourlyCents),
    cardFeePct: num("cardFeePct", DEFAULT_PRICING.cardFeePct),
    pixDiscountPct: num("pixDiscountPct", DEFAULT_PRICING.pixDiscountPct),
    targetMarginPct: num("targetMarginPct", DEFAULT_PRICING.targetMarginPct),
    roundUp: get("roundUp") == null ? DEFAULT_PRICING.roundUp : get("roundUp") === "1",
  };
}

export async function getSupplies(): Promise<SupplyLite[]> {
  return db.supply.findMany({
    orderBy: [{ kind: "asc" }, { name: "asc" }],
    select: { id: true, kind: true, name: true, packQuantity: true, packPriceCents: true },
  });
}
