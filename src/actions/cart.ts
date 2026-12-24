"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { CART_MAX_QTY, readCart, writeCart } from "@/lib/cart";

export type CartActionState = { ok?: boolean; error?: string; at?: number } | null;

export async function addToCart(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const productId = String(formData.get("productId") ?? "");
  const qty = Math.max(1, Math.min(CART_MAX_QTY, Number(formData.get("quantity")) || 1));

  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product || product.status !== "PUBLISHED") return { error: "Produto indisponível." };

  const cart = await readCart();
  const line = cart.find((e) => e.p === productId);
  const desired = (line?.q ?? 0) + qty;
  const limit = product.madeToOrder ? CART_MAX_QTY : Math.min(CART_MAX_QTY, product.stock);
  if (limit <= 0) return { error: "Este item esgotou." };
  if (desired > limit) return { error: `Só é possível levar ${limit} unidade(s) deste item.` };

  if (line) line.q = desired;
  else cart.push({ p: productId, q: qty });
  await writeCart(cart);
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now() };
}

export async function updateCartItem(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const qty = Math.max(0, Math.min(CART_MAX_QTY, Number(formData.get("quantity")) || 0));
  const cart = await readCart();
  await writeCart(
    qty === 0 ? cart.filter((e) => e.p !== productId) : cart.map((e) => (e.p === productId ? { ...e, q: qty } : e)),
  );
  revalidatePath("/", "layout");
}
