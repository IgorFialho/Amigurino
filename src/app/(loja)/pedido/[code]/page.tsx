import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUS, formatBRL, formatDate } from "@/lib/format";
import { syncMercadoPagoPayment } from "@/lib/orders";
import { paymentsMode } from "@/lib/payments";
import { retryPayment, simulateDemoPayment } from "@/actions/checkout";
import { ProductImage } from "@/components/product-image";
import { Summary } from "@/components/order-summary";
import { SubmitButton } from "@/components/submit-button";
import { OrderTimeline } from "@/components/order-timeline";

export const metadata = { title: "Pedido" };
export const dynamic = "force-dynamic";

type Search = { payment_id?: string; collection_id?: string; erro?: string; pago?: string };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<Search>;
}) {
  const { code } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/pedido/${code}`);

  // Voltando do Mercado Pago: confirma o pagamento direto na API
  const returnedPaymentId = sp.payment_id ?? sp.collection_id;
  if (returnedPaymentId) await syncMercadoPagoPayment(returnedPaymentId);

  const order = await db.order.findUnique({
    where: { code },
    include: { items: { include: { product: { select: { slug: true } } } } },
  });
  if (!order || (order.userId !== user.id && user.role !== "ADMIN")) notFound();

  const status = ORDER_STATUS[order.status] ?? ORDER_STATUS.PENDING_PAYMENT;
  const pending = order.status === "PENDING_PAYMENT";
  const demo = order.paymentMethod === "DEMO" && paymentsMode() === "DEMO";

  return (
    <div className="mx-auto max-w-5xl px-4 pt-12 sm:px-6">
      {sp.pago && order.status === "PAID" && (
        <div className="mb-8 rounded-[2rem] border-2 border-plum bg-mint-200 p-6 text-center shadow-pop">
          <p className="font-display text-3xl italic">Obaaa! Pagamento confirmado 🧶</p>
          <p className="mt-1 text-plum-soft">Seu bichinho já entrou na fila do carinho. Você acompanha tudo por aqui.</p>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">Pedido {order.code}</span>
          <h1 className="mt-2 font-display text-5xl font-medium tracking-tight">
            {pending ? "Quase lá!" : order.status === "CANCELED" ? "Pedido cancelado" : "Obrigada pelo carinho!"}
          </h1>
          <p className="mt-2 text-plum-soft">Feito em {formatDate(order.createdAt)}</p>
        </div>
        <span className={`chip border-2 border-plum px-4 py-2 text-sm ${status.tone}`}>{status.label}</span>
      </div>

      {order.status !== "CANCELED" && <OrderTimeline status={order.status} className="mt-10" />}

      {pending && (
        <section className="mt-10 rounded-[2rem] border-2 border-plum bg-lilac-100 p-6 md:p-8">
          {sp.erro === "pagamento" && (
            <p className="mb-4 rounded-2xl bg-rose-50 p-3 text-sm font-bold text-rose-800">
              Não conseguimos abrir o pagamento agora. Tente de novo em instantes.
            </p>
          )}
          {demo ? (
            <div className="grid items-center gap-6 md:grid-cols-[180px_1fr]">
              <div className="knit grid aspect-square place-items-center rounded-3xl border-2 border-plum bg-white p-4">
                <span className="text-center font-display text-lg italic">Pix de mentirinha</span>
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold">Pagamento (modo demonstração)</h2>
                <p className="mt-2 text-plum-soft">
                  Configure o <strong>MERCADOPAGO_ACCESS_TOKEN</strong> no arquivo .env para receber pagamentos reais. Por enquanto,
                  simule a aprovação para testar o fluxo completo do pedido.
                </p>
                <form action={simulateDemoPayment} className="mt-5">
                  <input type="hidden" name="code" value={order.code} />
                  <SubmitButton className="btn btn-dark" pendingText="Aprovando…">
                    Simular pagamento aprovado · {formatBRL(order.totalCents)}
                  </SubmitButton>
                </form>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold">Falta só o pagamento</h2>
                <p className="mt-1 text-plum-soft">Pague com Pix, cartão ou boleto pelo Mercado Pago. A confirmação é automática.</p>
              </div>
              <form action={retryPayment}>
                <input type="hidden" name="code" value={order.code} />
                <SubmitButton className="btn btn-dark" pendingText="Abrindo…">
                  Pagar {formatBRL(order.totalCents)}
                </SubmitButton>
              </form>
            </div>
          )}
        </section>
      )}

      {order.trackingCode && (
        <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border-2 border-plum bg-mint-100 p-6">
          <div>
            <span className="eyebrow">Código de rastreio</span>
            <p className="mt-1 font-mono text-2xl font-bold">{order.trackingCode}</p>
          </div>
          <a
            className="btn btn-light btn-sm"
            href={`https://rastreamento.correios.com.br/app/index.php?objetos=${encodeURIComponent(order.trackingCode)}`}
            target="_blank"
            rel="noreferrer"
          >
            Rastrear nos Correios
          </a>
        </section>
      )}

      <div className="mt-10 grid gap-8 md:grid-cols-[1fr_340px]">
        <section className="card p-6">
          <h2 className="font-display text-2xl font-semibold">Itens</h2>
          <ul className="mt-4 divide-y-2 divide-dashed divide-plum/10">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3">
                <ProductImage src={item.imageUrl} alt={item.name} seed={item.product?.slug ?? item.name} className="size-16 shrink-0 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  {item.product ? (
                    <Link href={`/produto/${item.product.slug}`} className="font-bold hover:underline">
                      {item.name}
                    </Link>
                  ) : (
                    <p className="font-bold">{item.name}</p>
                  )}
                  <p className="text-sm text-plum-soft">
                    {item.quantity} × {formatBRL(item.priceCents)}
                    {item.madeToOrder && " · sob encomenda"}
                  </p>
                </div>
                <span className="font-black">{formatBRL(item.priceCents * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <Summary subtotal={order.subtotalCents} shipping={order.shippingCents} total={order.totalCents} />
        </section>

        <section className="card h-fit p-6">
          <h2 className="font-display text-2xl font-semibold">Entrega</h2>
          <address className="mt-3 leading-relaxed text-plum-soft not-italic">
            <strong className="text-plum">{order.customerName}</strong>
            <br />
            {order.street}, {order.number}
            {order.complement && ` — ${order.complement}`}
            <br />
            {order.district} · {order.city}/{order.state}
            <br />
            CEP {order.cep.replace(/(\d{5})(\d{3})/, "$1-$2")}
          </address>
          {order.shippingService && (
            <p className="mt-4 rounded-2xl bg-lilac-100 p-3 text-sm">
              <strong>{order.shippingService}</strong>
              {order.shippingDays != null && <> · chega em até {order.shippingDays} dias úteis depois do envio</>}
            </p>
          )}
          {order.notes && (
            <p className="mt-4 rounded-2xl bg-paper p-3 text-sm">
              <strong>Recadinho:</strong> {order.notes}
            </p>
          )}
        </section>
      </div>

      <div className="mt-10 text-center">
        <Link href="/conta" className="btn btn-light">
          Ver todos os meus pedidos
        </Link>
      </div>
    </div>
  );
}
