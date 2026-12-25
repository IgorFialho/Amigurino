import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ORDER_STATUS, formatBRL, formatDate } from "@/lib/format";
import { PageHeader, Panel, StatusChip } from "@/components/admin/ui";
import { ProductImage } from "@/components/product-image";
import { OrderTimeline } from "@/components/order-timeline";
import { OrderStatusForm } from "@/components/admin/order-status-form";

export const metadata = { title: "Pedido" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, user: { select: { id: true, createdAt: true, _count: { select: { orders: true } } } } },
  });
  if (!order) notFound();

  const phoneDigits = order.customerPhone.replace(/\D/g, "");
  const wa = phoneDigits
    ? `https://wa.me/55${phoneDigits.replace(/^55/, "")}?text=${encodeURIComponent(`Oi, ${order.customerName.split(" ")[0]}! Aqui é da Amigurino, sobre o pedido ${order.code} 🧶`)}`
    : null;

  return (
    <>
      <PageHeader
        title={`Pedido ${order.code}`}
        subtitle={`Feito em ${formatDate(order.createdAt)}${order.paidAt ? ` · pago em ${formatDate(order.paidAt)}` : ""}`}
        back={{ href: "/admin/pedidos", label: "Pedidos" }}
        action={<StatusChip map={ORDER_STATUS} value={order.status} />}
      />

      {order.status !== "CANCELED" && (
        <Panel className="mb-6">
          <OrderTimeline status={order.status} />
        </Panel>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Panel title="Itens">
            <ul className="divide-y divide-plum/10">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-3">
                  <ProductImage src={item.imageUrl} alt={item.name} seed={item.name} className="size-16 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{item.name}</p>
                    <p className="text-sm text-plum-soft">
                      {item.quantity} × {formatBRL(item.priceCents)}
                      {item.madeToOrder && <span className="chip ml-2 bg-mint-100 text-mint-700">sob encomenda</span>}
                    </p>
                  </div>
                  <span className="font-black tabular-nums">{formatBRL(item.priceCents * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t-2 border-dashed border-plum/10 pt-4 text-sm">
              <Row label="Subtotal" value={formatBRL(order.subtotalCents)} />
              <Row label="Frete" value={order.shippingCents ? formatBRL(order.shippingCents) : "Grátis"} />
              {order.shippingService && (
                <Row label="Entrega" value={`${order.shippingService}${order.shippingDays != null ? ` · até ${order.shippingDays} dias úteis` : ""}`} />
              )}
              <Row label="Total" value={formatBRL(order.totalCents)} strong />
            </dl>
          </Panel>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Cliente">
              <p className="font-bold">{order.customerName}</p>
              <p className="text-sm text-plum-soft">{order.customerEmail}</p>
              <p className="text-sm text-plum-soft">{order.customerPhone}</p>
              {order.user && (
                <p className="mt-2 text-xs text-plum-soft">
                  Cliente desde {formatDate(order.user.createdAt)} · {order.user._count.orders} pedido(s)
                </p>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="btn btn-mint btn-sm mt-4">
                  Chamar no WhatsApp
                </a>
              )}
            </Panel>
            <Panel title="Entrega">
              <address className="text-sm leading-relaxed not-italic">
                {order.street}, {order.number}
                {order.complement && ` — ${order.complement}`}
                <br />
                {order.district}
                <br />
                {order.city}/{order.state} · CEP {order.cep.replace(/(\d{5})(\d{3})/, "$1-$2")}
              </address>
              {order.notes && (
                <p className="mt-3 rounded-2xl bg-pink-50 p-3 text-sm">
                  <strong>Recadinho:</strong> {order.notes}
                </p>
              )}
            </Panel>
          </div>
        </div>

        <div className="space-y-6">
          <Panel title="Atualizar pedido">
            <OrderStatusForm id={order.id} status={order.status} trackingCode={order.trackingCode ?? ""} />
          </Panel>
          <Panel title="Pagamento">
            <dl className="space-y-1 text-sm">
              <Row label="Meio" value={order.paymentMethod === "DEMO" ? "Demonstração" : "Mercado Pago"} />
              <Row label="ID do pagamento" value={order.paymentId ?? "—"} />
              <Row label="Pago em" value={order.paidAt ? formatDate(order.paidAt) : "—"} />
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "text-base font-black" : ""}`}>
      <dt className={strong ? "" : "text-plum-soft"}>{label}</dt>
      <dd className="text-right font-bold break-all">{value}</dd>
    </div>
  );
}
