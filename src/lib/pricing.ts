/**
 * Custos e precificação — todas as contas ficam aqui (usadas na tela e no servidor).
 *
 *   valor unitário   = preço do pacote ÷ quantidade do pacote   (R$/par ou R$/g)
 *   materiais        = Σ quantidade × valor unitário  + extras
 *   mão de obra      = minutos × (valor da hora ÷ 60)   ou   valor fechado
 *   custo total      = materiais + mão de obra
 *   preço sugerido   = custo ÷ (1 − taxa da maquininha − margem alvo)
 *                      → assim, depois de pagar a taxa, sobra exatamente a margem alvo como lucro
 *   lucro (cartão)   = preço − custo − preço × taxa
 *   lucro (Pix)      = preço × (1 − desconto Pix) − custo        (Pix não paga taxa)
 */

export type SupplyKind = "EYE" | "YARN" | "STUFFING";
export type ItemKind = SupplyKind | "EXTRA";

export const SUPPLY_KINDS: Record<SupplyKind, { label: string; plural: string; unit: string; unitLong: string; packLabel: string }> = {
  EYE: { label: "Olhinho", plural: "Olhinhos", unit: "par", unitLong: "pares", packLabel: "Pares no pacote" },
  YARN: { label: "Linha", plural: "Linhas", unit: "g", unitLong: "gramas", packLabel: "Peso do pacote (g)" },
  STUFFING: { label: "Enchimento", plural: "Enchimento", unit: "g", unitLong: "gramas", packLabel: "Peso do pacote (g)" },
};

export const EYE_SIZES = ["8 mm", "10 mm", "14 mm", "Especial"] as const;

export type PricingConfig = {
  hourlyCents: number; // valor da hora
  cardFeePct: number; // taxa da maquininha (%)
  pixDiscountPct: number; // desconto no Pix (%)
  targetMarginPct: number; // lucro alvo (%) sobre o preço de venda
  roundUp: boolean; // arredonda a sugestão para cima (R$ inteiro)
};

export const DEFAULT_PRICING: PricingConfig = {
  hourlyCents: 2000,
  cardFeePct: 7,
  pixDiscountPct: 0,
  targetMarginPct: 40,
  roundUp: true,
};

export type SupplyLite = { id: string; kind: string; name: string; packQuantity: number; packPriceCents: number };

/** Valor por unidade (R$ por par ou por grama). */
export function unitCost(s: Pick<SupplyLite, "packQuantity" | "packPriceCents">) {
  return s.packQuantity > 0 ? s.packPriceCents / 100 / s.packQuantity : 0;
}

export type SheetItemInput = {
  kind: ItemKind;
  supplyId?: string | null;
  quantity?: number;
  description?: string | null;
  extraCents?: number;
};

export type SheetInput = {
  items: SheetItemInput[];
  laborMode: "TIME" | "FIXED";
  laborMinutes: number;
  laborFixedCents: number;
  /** Preço simulado; null = usar o sugerido. */
  priceCents: number | null;
};

export type SheetResult = {
  lines: { kind: ItemKind; label: string; detail: string; cost: number; missing?: boolean }[];
  materials: number;
  labor: number;
  cost: number;
  suggested: number | null; // null quando taxa + margem ≥ 100%
  price: number;
  usingSuggested: boolean;
  card: { price: number; fee: number; profit: number; margin: number };
  pix: { price: number; discount: number; profit: number; margin: number };
};

const fmtQty = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const pct = (profit: number, price: number) => (price > 0 ? profit / price : 0);

export function computeSheet(input: SheetInput, supplies: SupplyLite[], cfg: PricingConfig): SheetResult {
  const byId = new Map(supplies.map((s) => [s.id, s]));

  const lines = input.items.map((it) => {
    if (it.kind === "EXTRA") {
      const cost = (it.extraCents ?? 0) / 100;
      return { kind: it.kind, label: it.description?.trim() || "Extra", detail: "valor fixo", cost };
    }
    const s = it.supplyId ? byId.get(it.supplyId) : undefined;
    const q = it.quantity ?? 0;
    const unit = SUPPLY_KINDS[it.kind];
    if (!s) return { kind: it.kind, label: unit.label, detail: "insumo não escolhido", cost: 0, missing: q > 0 };
    const u = unitCost(s);
    return {
      kind: it.kind,
      label: `${unit.label} ${s.name}`,
      detail: `${fmtQty(q)} ${q === 1 && it.kind === "EYE" ? unit.unit : it.kind === "EYE" ? unit.unitLong : unit.unit} × R$ ${u.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`,
      cost: q * u,
    };
  });

  const materials = lines.reduce((sum, l) => sum + l.cost, 0);
  const labor =
    input.laborMode === "FIXED" ? input.laborFixedCents / 100 : (input.laborMinutes * cfg.hourlyCents) / 100 / 60;
  const cost = materials + labor;

  const fee = cfg.cardFeePct / 100;
  const denom = 1 - fee - cfg.targetMarginPct / 100;
  let suggested: number | null = null;
  if (denom > 0 && cost > 0) {
    const raw = cost / denom;
    suggested = cfg.roundUp ? Math.ceil(raw - 1e-9) : Math.round(raw * 100) / 100;
  } else if (cost === 0) suggested = 0;

  const usingSuggested = input.priceCents == null;
  const price = usingSuggested ? (suggested ?? 0) : input.priceCents! / 100;

  const cardFee = price * fee;
  const cardProfit = price - cost - cardFee;
  const pixPrice = price * (1 - cfg.pixDiscountPct / 100);
  const pixProfit = pixPrice - cost;

  return {
    lines,
    materials,
    labor,
    cost,
    suggested,
    price,
    usingSuggested,
    card: { price, fee: cardFee, profit: cardProfit, margin: pct(cardProfit, price) },
    pix: { price: pixPrice, discount: price - pixPrice, profit: pixProfit, margin: pct(pixProfit, pixPrice) },
  };
}

/** R$ com 2 casas (arredonda só na exibição). */
export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
/** R$ com até 4 casas — para valores unitários como R$ 0,2165/g. */
export const brlUnit = (n: number) =>
  "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
export const percent = (ratio: number) => (ratio * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";

/** Lê números digitados no formato brasileiro ("21,65", "1.000", "7,5"). */
export function parseDecimal(input: string | number | null | undefined): number {
  if (typeof input === "number") return Number.isFinite(input) ? input : 0;
  if (!input) return 0;
  let s = String(input).trim().replace(/\s|R\$/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // "1.000" = mil
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}
