import { syncMercadoPagoPayment } from "@/lib/orders";

/**
 * Webhook do Mercado Pago. Nunca confiamos no corpo da notificação:
 * buscamos o pagamento direto na API com o nosso token e só então atualizamos o pedido.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  let paymentId = url.searchParams.get("data.id") ?? url.searchParams.get("id");
  let type = url.searchParams.get("type") ?? url.searchParams.get("topic");

  try {
    const body = (await req.json()) as { type?: string; action?: string; data?: { id?: string | number } };
    paymentId = body?.data?.id != null ? String(body.data.id) : paymentId;
    type = body?.type ?? type;
  } catch {
    /* corpo vazio */
  }

  if (paymentId && (!type || type === "payment")) {
    await syncMercadoPagoPayment(paymentId);
  }
  return new Response("ok");
}
