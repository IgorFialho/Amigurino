import "server-only";
import { boxFor, getSettings, shippingFor, type StoreSettings } from "./settings";
import type { CartLine } from "./cart";

/**
 * Frete calculado pelo Melhor Envio (https://docs.melhorenvio.com.br).
 * Sem token/CEP de origem — ou se a API falhar — usa o frete fixo das configurações,
 * para a venda nunca travar.
 */
export type ShippingOption = {
  id: string; // id do serviço no Melhor Envio, ou "flat"
  name: string; // "PAC", "SEDEX", ".Package"…
  company: string; // "Correios", "Jadlog"…
  priceCents: number; // já com frete grátis aplicado
  originalCents: number; // preço antes do frete grátis
  days: number | null; // dias úteis (transporte + postagem)
  free: boolean;
};
export type ShippingQuote = { options: ShippingOption[]; source: "melhorenvio" | "flat"; notice?: string };

const MAX_OPTIONS = 5;
const CACHE_MS = 10 * 60_000;
const cache = new Map<string, { at: number; quote: ShippingQuote }>();

function apiBase() {
  return process.env.MELHORENVIO_SANDBOX === "1" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
}

export function melhorEnvioStatus(settings?: StoreSettings) {
  if (!process.env.MELHORENVIO_TOKEN?.trim()) return false;
  if (settings && settings.originCep.replace(/\D/g, "").length !== 8) return "falta o CEP de origem (Painel → Configurações → Frete)";
  return process.env.MELHORENVIO_SANDBOX === "1" ? "ok (sandbox)" : "ok";
}

function flatQuote(subtotalCents: number, settings: StoreSettings, notice?: string): ShippingQuote {
  const price = shippingFor(subtotalCents, settings);
  const original = Number(settings.shippingFlatCents) || 0;
  return {
    source: "flat",
    notice,
    options: [{ id: "flat", name: "Entrega padrão", company: "", priceCents: price, originalCents: original, days: null, free: price === 0 && original > 0 }],
  };
}

type MeService = {
  id: number;
  name: string;
  price?: string;
  custom_price?: string;
  delivery_time?: number;
  custom_delivery_time?: number;
  company?: { name?: string };
  error?: string;
};

/** Cotação para o carrinho até o CEP informado. */
export async function quoteShipping(cepTo: string, lines: CartLine[], subtotalCents: number): Promise<ShippingQuote> {
  const settings = await getSettings();
  const to = cepTo.replace(/\D/g, "");
  const from = settings.originCep.replace(/\D/g, "");
  const token = process.env.MELHORENVIO_TOKEN?.trim();
  if (!token || from.length !== 8 || to.length !== 8 || lines.length === 0) return flatQuote(subtotalCents, settings);

  const key = [to, from, subtotalCents, settings.freeShippingMinCents, settings.shippingExtraDays, ...lines.map((l) => `${l.productId}:${l.quantity}:${l.packageSize}`)].join("|");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.quote;

  try {
    const products = lines.map((l) => {
      const box = boxFor(l.packageSize, settings);
      return { id: l.productId, width: box.width, height: box.height, length: box.length, weight: box.weight, insurance_value: l.priceCents / 100, quantity: l.quantity };
    });
    const contact = settings.contactEmail.trim();
    const res = await fetch(`${apiBase()}/api/v2/me/shipment/calculate`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        // o Melhor Envio pede o nome da aplicação e um e-mail de contato técnico
        "User-Agent": contact ? `Amigurino (${contact})` : "Amigurino",
      },
      body: JSON.stringify({ from: { postal_code: from }, to: { postal_code: to }, products, options: { receipt: false, own_hand: false } }),
      signal: AbortSignal.timeout(12_000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Melhor Envio respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = (await res.json()) as MeService[];

    const extra = Math.max(0, Number(settings.shippingExtraDays) || 0);
    let options: ShippingOption[] = data
      .filter((s) => !s.error && (s.custom_price ?? s.price))
      .map((s) => {
        const cents = Math.round(Number(s.custom_price ?? s.price) * 100);
        const days = s.custom_delivery_time ?? s.delivery_time;
        return { id: String(s.id), name: s.name, company: s.company?.name ?? "", priceCents: cents, originalCents: cents, days: days != null ? days + extra : null, free: false };
      })
      .filter((o) => o.priceCents > 0)
      .sort((a, b) => a.priceCents - b.priceCents)
      .slice(0, MAX_OPTIONS);

    if (options.length === 0) return flatQuote(subtotalCents, settings, "Não encontramos transportadoras para esse CEP; usamos o frete padrão.");

    // frete grátis acima do valor configurado: a opção mais barata sai de graça
    const freeMin = Number(settings.freeShippingMinCents) || 0;
    if (freeMin > 0 && subtotalCents >= freeMin) options = options.map((o, i) => (i === 0 ? { ...o, priceCents: 0, free: true } : o));

    const quote: ShippingQuote = { source: "melhorenvio", options };
    cache.set(key, { at: Date.now(), quote });
    if (cache.size > 300) cache.delete(cache.keys().next().value!);
    return quote;
  } catch (err) {
    console.error("Falha na cotação do Melhor Envio:", (err as Error).message);
    return flatQuote(subtotalCents, settings);
  }
}

export function optionLabel(o: Pick<ShippingOption, "company" | "name">) {
  return [o.company, o.name].filter(Boolean).join(" ");
}
