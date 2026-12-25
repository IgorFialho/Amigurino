"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCartDetails, writeCart } from "@/lib/cart";
import { generateOrderCode, markOrderPaid } from "@/lib/orders";
import { createMercadoPagoPreference, paymentsMode } from "@/lib/payments";
import { onlyDigits } from "@/lib/format";
import { invalidateCatalog } from "@/lib/catalog";
import { optionLabel, quoteShipping } from "@/lib/shipping";

export type CheckoutState = { error?: string } | null;

const addressSchema = z.object({
  customerName: z.string().trim().min(3, "Informe o nome completo."),
  customerPhone: z.string().trim().refine((v) => onlyDigits(v).length >= 10, "Informe um telefone com DDD."),
  cep: z.string().refine((v) => onlyDigits(v).length === 8, "CEP inválido."),
  street: z.string().trim().min(2, "Informe a rua."),
  number: z.string().trim().min(1, "Informe o número."),
  complement: z.string().trim().optional(),
  district: z.string().trim().min(2, "Informe o bairro."),
  city: z.string().trim().min(2, "Informe a cidade."),
  state: z.string().trim().length(2, "Informe a UF com 2 letras."),
  notes: z.string().trim().max(1000).optional(),
});

class StockError extends Error {}

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar?next=/checkout");

  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const a = parsed.data;

  const cart = await getCartDetails();
  if (cart.lines.length === 0) return { error: "Seu carrinho está vazio." };
  if (cart.hasProblems) return { error: "Alguns itens do carrinho mudaram. Revise o carrinho antes de continuar." };

  // o valor do frete nunca vem do navegador: cota de novo e confere a opção escolhida
  const quote = await quoteShipping(a.cep, cart.lines, cart.subtotalCents);
  const chosen = String(formData.get("shippingOption") ?? "");
  const shipping = quote.options.find((o) => o.id === chosen) ?? (quote.source === "flat" ? quote.options[0] : undefined);
  if (quote.invalidCep) return { error: "Não encontramos esse CEP. Confira os números do CEP de entrega." };
  if (!shipping) return { error: "Escolha a forma de entrega (os valores do frete podem ter mudado — confira as opções)." };

  const mode = paymentsMode();
  let order;
  try {
    order = await db.$transaction(async (tx) => {
      // Reserva o estoque de forma atômica (só baixa se ainda houver quantidade)
      for (const line of cart.lines) {
        if (line.madeToOrder) continue;
        const res = await tx.product.updateMany({
          where: { id: line.productId, stock: { gte: line.quantity }, status: "PUBLISHED" },
          data: { stock: { decrement: line.quantity } },
        });
        if (res.count === 0) throw new StockError(`"${line.name}" acabou de esgotar. Revise seu carrinho.`);
      }
      return tx.order.create({
        data: {
          code: generateOrderCode(),
          userId: user.id,
          paymentMethod: mode,
          subtotalCents: cart.subtotalCents,
          shippingCents: shipping.priceCents,
          totalCents: cart.subtotalCents + shipping.priceCents,
          shippingService: optionLabel(shipping),
          shippingDays: shipping.days,
          customerName: a.customerName,
          customerEmail: user.email,
          customerPhone: a.customerPhone,
          cep: onlyDigits(a.cep),
          street: a.street,
          number: a.number,
          complement: a.complement || null,
          district: a.district,
          city: a.city,
          state: a.state.toUpperCase(),
          notes: a.notes || null,
          items: {
            create: cart.lines.map((l) => ({
              productId: l.productId,
              name: l.name,
              imageUrl: l.imageUrl,
              priceCents: l.priceCents,
              quantity: l.quantity,
              madeToOrder: l.madeToOrder,
            })),
          },
        },
      });
    });
  } catch (err) {
    if (err instanceof StockError) return { error: err.message };
    throw err;
  }

  await db.user.update({ where: { id: user.id }, data: { phone: a.customerPhone } });
  await writeCart([]);
  invalidateCatalog(); // estoque mudou
  revalidatePath("/", "layout");

  let destination = `/pedido/${order.code}`;
  if (mode === "MERCADOPAGO") {
    try {
      const pref = await createMercadoPagoPreference({
        orderId: order.id,
        orderCode: order.code,
        payerName: a.customerName,
        payerEmail: user.email,
        shippingCents: order.shippingCents,
        items: cart.lines.map((l) => ({
          id: l.productId,
          title: l.name,
          quantity: l.quantity,
          unitPriceCents: l.priceCents,
          pictureUrl: l.imageUrl,
        })),
      });
      await db.order.update({ where: { id: order.id }, data: { paymentUrl: pref.url } });
      destination = pref.url;
    } catch (err) {
      console.error(err);
      // O pedido existe; a cliente pode tentar pagar de novo pela página do pedido.
      destination = `/pedido/${order.code}?erro=pagamento`;
    }
  }

  redirect(destination);
}

/** Tenta (re)gerar o link de pagamento do Mercado Pago para um pedido pendente. */
export async function retryPayment(formData: FormData) {
  const user = await getCurrentUser();
  const code = String(formData.get("code") ?? "");
  const order = await db.order.findUnique({ where: { code }, include: { items: true } });
  if (!user || !order || (order.userId !== user.id && user.role !== "ADMIN")) redirect("/conta");
  if (order.status !== "PENDING_PAYMENT" || paymentsMode() !== "MERCADOPAGO") redirect(`/pedido/${code}`);

  let url: string;
  try {
    const pref = await createMercadoPagoPreference({
      orderId: order.id,
      orderCode: order.code,
      payerName: order.customerName,
      payerEmail: order.customerEmail,
      shippingCents: order.shippingCents,
      items: order.items.map((i) => ({
        id: i.productId ?? i.id,
        title: i.name,
        quantity: i.quantity,
        unitPriceCents: i.priceCents,
        pictureUrl: i.imageUrl,
      })),
    });
    url = pref.url;
    await db.order.update({ where: { id: order.id }, data: { paymentUrl: url, paymentMethod: "MERCADOPAGO" } });
  } catch (err) {
    console.error(err);
    redirect(`/pedido/${code}?erro=pagamento`);
  }
  redirect(url);
}

/** Modo demonstração: simula a aprovação do pagamento. */
export async function simulateDemoPayment(formData: FormData) {
  const user = await getCurrentUser();
  const code = String(formData.get("code") ?? "");
  const order = await db.order.findUnique({ where: { code } });
  if (!user || !order || (order.userId !== user.id && user.role !== "ADMIN")) redirect("/conta");
  if (paymentsMode() === "DEMO" && order.paymentMethod === "DEMO") {
    await markOrderPaid(order.id, `demo-${Date.now()}`);
  }
  revalidatePath(`/pedido/${code}`);
  redirect(`/pedido/${code}?pago=1`);
}
