import "server-only";
import { db } from "./db";
import { fetchMercadoPagoPayment } from "./payments";
import { invalidateCatalog } from "./catalog";

export function generateOrderCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  for (const b of bytes) code += alphabet[b % alphabet.length];
  return `AMG-${code}`;
}

/** Marca o pedido como pago (idempotente). */
export async function markOrderPaid(orderId: string, paymentId?: string) {
  await db.order.updateMany({
    where: { id: orderId, status: "PENDING_PAYMENT" },
    data: { status: "PAID", paidAt: new Date(), ...(paymentId ? { paymentId } : {}) },
  });
}

/** Cancela o pedido e devolve o estoque reservado (apenas uma vez). */
export async function cancelOrder(orderId: string) {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return;
    if (!order.stockRestored) {
      for (const item of order.items) {
        if (item.productId && !item.madeToOrder) {
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }
    await tx.order.update({
      where: { id: orderId },
      data: { status: "CANCELED", stockRestored: true },
    });
  });
  invalidateCatalog(); // estoque devolvido
}

/** Consulta o pagamento no Mercado Pago e sincroniza o pedido. */
export async function syncMercadoPagoPayment(paymentId: string) {
  const payment = await fetchMercadoPagoPayment(paymentId);
  if (!payment?.external_reference) return null;
  const order = await db.order.findUnique({ where: { id: payment.external_reference } });
  if (!order) return null;

  if (payment.status === "approved") {
    // Confere o valor antes de aprovar
    if (Math.round(payment.transaction_amount * 100) >= order.totalCents) {
      await markOrderPaid(order.id, String(payment.id));
    }
  } else if (["rejected", "cancelled"].includes(payment.status) && order.status === "PENDING_PAYMENT") {
    await db.order.update({ where: { id: order.id }, data: { paymentId: String(payment.id) } });
  } else if (payment.status === "refunded" && order.status !== "CANCELED") {
    await cancelOrder(order.id);
  }
  return payment;
}
