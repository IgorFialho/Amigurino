"use server";

import { getCartDetails } from "@/lib/cart";
import { quoteShipping, type ShippingQuote } from "@/lib/shipping";

export type ShippingResult = ShippingQuote & { error?: string };

/** Cotação de frete para a sacola atual até o CEP informado. */
export async function getShippingOptions(cep: string): Promise<ShippingResult> {
  const digits = String(cep ?? "").replace(/\D/g, "");
  if (digits.length !== 8) return { options: [], source: "flat", error: "Digite um CEP com 8 números." };
  const cart = await getCartDetails();
  if (cart.lines.length === 0) return { options: [], source: "flat", error: "Sua sacola está vazia." };
  const quote = await quoteShipping(digits, cart.lines, cart.subtotalCents);
  if (quote.invalidCep) return { ...quote, error: "Não encontramos esse CEP. Confira os números." };
  return quote;
}
