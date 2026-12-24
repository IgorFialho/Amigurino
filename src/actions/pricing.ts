"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseBRLToCents } from "@/lib/format";
import { EYE_SIZES, computeSheet, parseDecimal, type SheetInput } from "@/lib/pricing";
import { PRICING_KEYS, getPricingConfig, getSupplies } from "@/lib/pricing-server";
import { invalidateCatalog } from "@/lib/catalog";

export type PricingState = { error?: string; success?: string } | null;

const refresh = () => revalidatePath("/admin/custos", "layout");

/* ---------- valores padrão ---------- */

export async function savePricingConfig(_prev: PricingState, formData: FormData): Promise<PricingState> {
  await requireAdmin();
  const hourlyCents = parseBRLToCents(String(formData.get("hourly") ?? ""));
  const cardFeePct = parseDecimal(String(formData.get("cardFee") ?? ""));
  const pixDiscountPct = parseDecimal(String(formData.get("pixDiscount") ?? ""));
  const targetMarginPct = parseDecimal(String(formData.get("targetMargin") ?? ""));
  const roundUp = formData.get("roundUp") === "on";

  if (hourlyCents == null || hourlyCents < 0) return { error: "Informe o valor da sua hora (ex.: 20,00)." };
  if (cardFeePct < 0 || cardFeePct >= 100) return { error: "A taxa da maquininha precisa ficar entre 0% e 99%." };
  if (pixDiscountPct < 0 || pixDiscountPct >= 100) return { error: "O desconto no Pix precisa ficar entre 0% e 99%." };
  if (targetMarginPct < 0 || targetMarginPct >= 100) return { error: "O lucro alvo precisa ficar entre 0% e 99%." };
  if (cardFeePct + targetMarginPct >= 100)
    return { error: "Taxa da maquininha + lucro alvo precisam somar menos de 100% (senão não existe preço que feche a conta)." };

  const values: Record<keyof typeof PRICING_KEYS, string> = {
    hourlyCents: String(hourlyCents),
    cardFeePct: String(cardFeePct),
    pixDiscountPct: String(pixDiscountPct),
    targetMarginPct: String(targetMarginPct),
    roundUp: roundUp ? "1" : "0",
  };
  await db.$transaction(
    Object.entries(values).map(([k, value]) =>
      db.setting.upsert({
        where: { key: PRICING_KEYS[k as keyof typeof PRICING_KEYS] },
        create: { key: PRICING_KEYS[k as keyof typeof PRICING_KEYS], value },
        update: { value },
      }),
    ),
  );
  refresh();
  return { success: "Valores padrão salvos! As fichas já foram recalculadas." };
}

/* ---------- insumos ---------- */

export async function saveSupply(_prev: PricingState, formData: FormData): Promise<PricingState> {
  await requireAdmin();
  const id = (formData.get("id") as string) || undefined;
  const kind = String(formData.get("kind"));
  if (!["EYE", "YARN", "STUFFING"].includes(kind)) return { error: "Tipo de insumo inválido." };

  let name = String(formData.get("name") ?? "").trim();
  if (kind === "EYE") {
    const size = String(formData.get("size") ?? "");
    if (!EYE_SIZES.includes(size as (typeof EYE_SIZES)[number])) return { error: "Escolha o tamanho do olhinho." };
    name = size === "Especial" && name ? `Especial · ${name}` : size;
  }
  if (!name) return { error: kind === "YARN" ? "Dê um nome à linha (ex.: Chenille rosa)." : "Dê um nome ao enchimento." };

  const packQuantity = parseDecimal(String(formData.get("packQuantity") ?? ""));
  const packPriceCents = parseBRLToCents(String(formData.get("packPrice") ?? ""));
  if (!(packQuantity > 0)) return { error: kind === "EYE" ? "Informe quantos pares vêm no pacote." : "Informe o peso do pacote em gramas." };
  if (packPriceCents == null || packPriceCents <= 0) return { error: "Informe o valor pago no pacote (ex.: 18,00)." };

  const data = { kind, name: name.slice(0, 80), packQuantity, packPriceCents };
  if (id) await db.supply.update({ where: { id }, data });
  else await db.supply.create({ data });
  refresh();
  return { success: id ? "Insumo atualizado!" : "Insumo cadastrado!" };
}

export async function deleteSupply(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const inUse = await db.costSheetItem.count({ where: { supplyId: id } });
  if (inUse > 0) {
    // não apaga: as fichas que usam este insumo perderiam o cálculo
    redirect(`/admin/custos/insumos?emuso=${inUse}`);
  }
  await db.supply.delete({ where: { id } });
  refresh();
}

/* ---------- fichas das peças ---------- */

const itemSchema = z.object({
  kind: z.enum(["EYE", "YARN", "STUFFING", "EXTRA"]),
  supplyId: z.string().nullish(),
  quantity: z.number().min(0).max(100000).optional(),
  description: z.string().max(120).nullish(),
  extraCents: z.number().int().min(0).max(10_000_000).optional(),
});

const sheetSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Dê um nome à peça (ex.: Gato Bola)."),
  productId: z.string().nullish(),
  laborMode: z.enum(["TIME", "FIXED"]),
  laborMinutes: z.number().int().min(0).max(100000),
  laborFixedCents: z.number().int().min(0).max(100_000_000),
  priceCents: z.number().int().min(0).max(100_000_000).nullable(),
  items: z.array(itemSchema).max(60),
  applyPrice: z.boolean().optional(),
});

export async function saveCostSheet(payload: unknown): Promise<PricingState & { id?: string }> {
  await requireAdmin();
  const parsed = sheetSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const s = parsed.data;

  // linhas vazias não são salvas
  const items = s.items.filter((it) => (it.kind === "EXTRA" ? (it.extraCents ?? 0) > 0 || it.description?.trim() : (it.quantity ?? 0) > 0));
  if (items.some((it) => it.kind !== "EXTRA" && !it.supplyId)) return { error: "Escolha o insumo de cada linha preenchida." };

  if (s.productId) {
    const other = await db.costSheet.findFirst({ where: { productId: s.productId, id: { not: s.id } }, select: { name: true } });
    if (other) return { error: `Esse produto já tem uma ficha ("${other.name}"). Abra aquela ficha ou escolha outro produto.` };
  }

  const data = {
    name: s.name,
    productId: s.productId || null,
    laborMode: s.laborMode,
    laborMinutes: s.laborMode === "TIME" ? s.laborMinutes : 0,
    laborFixedCents: s.laborMode === "FIXED" ? s.laborFixedCents : 0,
    priceCents: s.priceCents,
  };
  const rows = items.map((it, position) => ({
    kind: it.kind,
    supplyId: it.kind === "EXTRA" ? null : it.supplyId!,
    quantity: it.kind === "EXTRA" ? 0 : it.quantity ?? 0,
    description: it.kind === "EXTRA" ? it.description?.trim() || null : null,
    extraCents: it.kind === "EXTRA" ? it.extraCents ?? 0 : 0,
    position,
  }));

  const sheet = await db.$transaction(async (tx) => {
    if (s.id) {
      await tx.costSheetItem.deleteMany({ where: { sheetId: s.id } });
      return tx.costSheet.update({ where: { id: s.id }, data: { ...data, items: { create: rows } } });
    }
    return tx.costSheet.create({ data: { ...data, items: { create: rows } } });
  });

  // "Usar este preço na loja": copia o preço (simulado ou sugerido) para o produto vinculado
  let applied = "";
  if (s.applyPrice && sheet.productId) {
    const [cfg, supplies] = await Promise.all([getPricingConfig(), getSupplies()]);
    const result = computeSheet({ ...(data as Omit<SheetInput, "items">), items: rows }, supplies, cfg);
    const cents = Math.round(result.price * 100);
    if (cents > 0) {
      await db.product.update({ where: { id: sheet.productId }, data: { priceCents: cents, compareAtCents: null } });
      invalidateCatalog();
      revalidatePath("/", "layout");
      applied = ` Preço da loja atualizado para ${result.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.`;
    }
  }
  refresh();
  return { success: "Ficha salva!" + applied, id: sheet.id };
}

export async function deleteCostSheet(formData: FormData) {
  await requireAdmin();
  await db.costSheet.delete({ where: { id: String(formData.get("id")) } });
  refresh();
  redirect("/admin/custos");
}
