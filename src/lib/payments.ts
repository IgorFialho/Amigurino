import "server-only";

/**
 * Integração com o Mercado Pago (Checkout Pro) via API REST.
 * Se MERCADOPAGO_ACCESS_TOKEN não estiver configurado, a loja roda em
 * MODO DEMONSTRAÇÃO: o pagamento é simulado numa página interna.
 */

const MP_API = "https://api.mercadopago.com";

export function paymentsMode(): "MERCADOPAGO" | "DEMO" {
  return process.env.MERCADOPAGO_ACCESS_TOKEN ? "MERCADOPAGO" : "DEMO";
}

export function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

type PreferenceInput = {
  orderId: string;
  orderCode: string;
  payerName: string;
  payerEmail: string;
  items: { id: string; title: string; quantity: number; unitPriceCents: number; pictureUrl?: string | null }[];
  shippingCents: number;
};

export async function createMercadoPagoPreference(input: PreferenceInput) {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) throw new Error("Mercado Pago não configurado");

  const base = siteUrl();
  const isPublicUrl = !/localhost|127\.0\.0\.1/.test(base);
  const orderPage = `${base}/pedido/${input.orderCode}`;

  const body = {
    external_reference: input.orderId,
    statement_descriptor: "AMIGURINO",
    payer: { name: input.payerName, email: input.payerEmail },
    items: input.items.map((i) => ({
      id: i.id,
      title: i.title,
      quantity: i.quantity,
      currency_id: "BRL",
      unit_price: i.unitPriceCents / 100,
      picture_url: i.pictureUrl ? new URL(i.pictureUrl, base).toString() : undefined,
    })),
    shipments: input.shippingCents > 0 ? { cost: input.shippingCents / 100, mode: "not_specified" } : undefined,
    back_urls: { success: orderPage, pending: orderPage, failure: orderPage },
    // O Mercado Pago só aceita auto_return e webhooks com URL pública
    ...(isPublicUrl
      ? { auto_return: "approved", notification_url: `${base}/api/webhooks/mercadopago` }
      : {}),
  };

  const res = await fetch(`${MP_API}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": input.orderId,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mercado Pago recusou a preferência (${res.status}): ${text.slice(0, 300)}`);
  }
  const data = (await res.json()) as { id: string; init_point: string };
  return { preferenceId: data.id, url: data.init_point };
}

export type MercadoPagoPayment = {
  id: number;
  status: string; // approved | pending | in_process | rejected | cancelled | refunded ...
  external_reference: string | null;
  transaction_amount: number;
};

export async function fetchMercadoPagoPayment(paymentId: string): Promise<MercadoPagoPayment | null> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token || !/^\d+$/.test(paymentId)) return null;
  const res = await fetch(`${MP_API}/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as MercadoPagoPayment;
}
