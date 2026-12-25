import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { getSettings, shippingFor } from "./settings";

const CART_COOKIE = "amg_cart";
const MAX_LINES = 40;
const MAX_QTY = 20;

export type CartEntry = { p: string; q: number };

export async function readCart(): Promise<CartEntry[]> {
  const jar = await cookies();
  const raw = jar.get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.p === "string" && Number.isInteger(e.q) && e.q > 0)
      .slice(0, MAX_LINES)
      .map((e) => ({ p: e.p, q: Math.min(e.q, MAX_QTY) }));
  } catch {
    return [];
  }
}

export async function writeCart(entries: CartEntry[]) {
  const jar = await cookies();
  const clean = entries.filter((e) => e.q > 0).slice(0, MAX_LINES);
  if (clean.length === 0) {
    jar.delete(CART_COOKIE);
    return;
  }
  jar.set(CART_COOKIE, JSON.stringify(clean), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function cartCount() {
  const cart = await readCart();
  return cart.reduce((n, e) => n + e.q, 0);
}

export const CART_MAX_QTY = MAX_QTY;

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  priceCents: number;
  quantity: number;
  madeToOrder: boolean;
  productionDays: number;
  packageSize: string; // caixa padrão (P | M | G), usada se faltar medida
  // peso (g) e medidas (cm) da peça embalada — base do cálculo do frete
  weightGrams: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  available: number; // estoque disponível (Infinity para sob encomenda)
  problem: string | null;
};

/** Monta o carrinho a partir do banco — preços e estoque sempre atuais. */
export async function getCartDetails() {
  const entries = await readCart();
  const settings = await getSettings();
  const products = entries.length
    ? await db.product.findMany({
        where: { id: { in: entries.map((e) => e.p) } },
        include: { images: { where: { kind: "IMAGE" }, orderBy: { position: "asc" }, take: 1 } },
      })
    : [];

  const lines: CartLine[] = [];
  for (const entry of entries) {
    const p = products.find((x) => x.id === entry.p);
    if (!p) continue;
    const available = p.madeToOrder ? Number.POSITIVE_INFINITY : p.stock;
    let problem: string | null = null;
    if (p.status !== "PUBLISHED") problem = "Este item não está mais disponível.";
    else if (!p.madeToOrder && p.stock <= 0) problem = "Esgotado.";
    else if (entry.q > available) problem = `Só temos ${available} em estoque.`;

    lines.push({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      imageUrl: p.images[0]?.url ?? null,
      priceCents: p.priceCents,
      quantity: entry.q,
      madeToOrder: p.madeToOrder,
      productionDays: p.productionDays,
      packageSize: p.packageSize,
      weightGrams: p.weightGrams,
      lengthCm: p.lengthCm,
      widthCm: p.widthCm,
      heightCm: p.heightCm,
      available,
      problem,
    });
  }

  const subtotalCents = lines.reduce((s, l) => s + l.priceCents * l.quantity, 0);
  const shippingCents = shippingFor(subtotalCents, settings);
  const freeShippingMin = Number(settings.freeShippingMinCents) || 0;
  const maxProductionDays = lines.reduce((m, l) => (l.madeToOrder ? Math.max(m, l.productionDays) : m), 0);

  return {
    lines,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingMin,
    missingForFreeShipping: freeShippingMin > 0 ? Math.max(0, freeShippingMin - subtotalCents) : 0,
    hasProblems: lines.some((l) => l.problem),
    maxProductionDays,
  };
}
