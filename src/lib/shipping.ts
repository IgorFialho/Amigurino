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
  tier?: string; // etiqueta da faixa: "Econômico" | "Padrão" | "Expresso" / "Premium"
};
export type ShippingQuote = { options: ShippingOption[]; source: "melhorenvio" | "flat"; notice?: string; invalidCep?: boolean };

/**
 * Três faixas de envio (barato, médio e caro), escolhidas para fazer sentido para a cliente:
 *  · Econômico — a mais barata;
 *  · Expresso  — a mais rápida (empate: a mais barata entre elas), que costuma ser a mais cara;
 *  · Padrão    — no meio: a mais barata que chega ANTES da econômica e custa menos que a expressa.
 * Se a mais barata já é a mais rápida, a terceira é a mais rápida entre as outras e o meio é o do meio em preço.
 * `sorted` vem ordenada por preço (empate: mais rápida primeiro).
 */
function pickTiers(sorted: ShippingOption[]): ShippingOption[] {
  if (sorted.length <= 1) return sorted.map((o) => ({ ...o, tier: "Econômico" }));
  const d = (o: ShippingOption) => o.days ?? 99;
  const cheap = sorted[0];
  const rest = sorted.slice(1);

  const minDays = Math.min(...rest.map(d));
  let top: ShippingOption;
  let topTier: string;
  if (minDays < d(cheap)) {
    top = rest.filter((o) => d(o) === minDays)[0]; // a mais barata entre as mais rápidas
    topTier = "Expresso";
  } else {
    // a mais barata já é a mais rápida: a terceira é a mais rápida entre as outras (empate: a mais barata)
    top = rest.filter((o) => d(o) === minDays)[0];
    topTier = d(top) <= d(cheap) ? "Expresso" : "Premium";
  }

  const others = rest.filter((o) => o !== top);
  const between = others.filter((o) => o.priceCents <= top.priceCents);
  const mid =
    between.find((o) => d(o) < d(cheap) && d(o) >= d(top)) ?? // mais rápida que a econômica
    between[Math.floor((between.length - 1) / 2)] ?? // senão, a do meio em preço
    others[Math.floor((others.length - 1) / 2)]; // (sempre três opções quando houver)

  const picks: ShippingOption[] = [{ ...cheap, tier: "Econômico" }];
  if (mid) picks.push({ ...mid, tier: "Padrão" });
  picks.push({ ...top, tier: topTier });
  return picks.sort((a, b) => a.priceCents - b.priceCents); // na tela, do mais barato ao mais caro
}

type PackageInput = Pick<CartLine, "packageSize" | "weightGrams" | "lengthCm" | "widthCm" | "heightCm">;

/** O produto tem peso e medidas próprios? */
export function hasMeasures(p: Pick<PackageInput, "weightGrams" | "lengthCm" | "widthCm" | "heightCm">) {
  return [p.weightGrams, p.lengthCm, p.widthCm, p.heightCm].every((n) => n != null && n > 0);
}

/** Pacote enviado à cotação: medidas do produto ou, se faltarem, a caixa padrão dele. */
export function packageOf(l: PackageInput, settings: StoreSettings) {
  if (hasMeasures(l)) return { length: l.lengthCm!, width: l.widthCm!, height: l.heightCm!, weight: l.weightGrams! / 1000 };
  return boxFor(l.packageSize, settings);
}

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

  const key = [
    to,
    from,
    subtotalCents,
    settings.freeShippingMinCents,
    settings.shippingExtraDays,
    ...lines.map((l) => {
      const b = packageOf(l, settings);
      return `${l.productId}:${l.quantity}:${b.length}x${b.width}x${b.height}x${b.weight}`;
    }),
  ].join("|");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.quote;

  try {
    const products = lines.map((l) => {
      const box = packageOf(l, settings);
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
    if (res.status === 422) {
      // CEP de destino que não existe: avisa a cliente em vez de cobrar o frete fixo
      const body = await res.text();
      if (/postal_code|cep/i.test(body)) return { options: [], source: "melhorenvio", invalidCep: true };
      throw new Error(`Melhor Envio respondeu 422: ${body.slice(0, 200)}`);
    }
    if (!res.ok) throw new Error(`Melhor Envio respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = (await res.json()) as MeService[];

    const extra = Math.max(0, Number(settings.shippingExtraDays) || 0);
    const all: ShippingOption[] = data
      .filter((s) => !s.error && (s.custom_price ?? s.price))
      .map((s) => {
        const cents = Math.round(Number(s.custom_price ?? s.price) * 100);
        const days = s.custom_delivery_time ?? s.delivery_time;
        return { id: String(s.id), name: s.name, company: s.company?.name ?? "", priceCents: cents, originalCents: cents, days: days != null ? days + extra : null, free: false };
      })
      .filter((o) => o.priceCents > 0)
      .sort((a, b) => a.priceCents - b.priceCents || (a.days ?? 99) - (b.days ?? 99));
    let options = pickTiers(all);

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
