import Link from "next/link";
import { db } from "@/lib/db";
import { ORDER_STATUS, formatBRL, formatDate } from "@/lib/format";
import { PageHeader, Panel, StatusChip, Empty } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";

export const metadata = { title: "Visão geral" };

const PAID_STATUSES = ["PAID", "IN_PRODUCTION", "SHIPPED", "DELIVERED"];
const DAYS = 14;

export default async function AdminDashboard() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const chartStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS - 1));

  const [monthAgg, toPrepare, awaitingPayment, published, recentOrders, lowStock, paidRecent] = await Promise.all([
    db.order.aggregate({
      where: { status: { in: PAID_STATUSES }, paidAt: { gte: monthStart } },
      _sum: { totalCents: true },
      _count: true,
    }),
    db.order.count({ where: { status: { in: ["PAID", "IN_PRODUCTION"] } } }),
    db.order.count({ where: { status: "PENDING_PAYMENT" } }),
    db.product.count({ where: { status: "PUBLISHED" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.product.findMany({
      where: { status: "PUBLISHED", madeToOrder: false, stock: { lte: 2 } },
      orderBy: { stock: "asc" },
      take: 6,
    }),
    db.order.findMany({
      where: { status: { in: PAID_STATUSES }, paidAt: { gte: chartStart } },
      select: { paidAt: true, totalCents: true },
    }),
  ]);

  // Faturamento por dia (últimos 14 dias)
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(chartStart);
    d.setDate(chartStart.getDate() + i);
    return { key: d.toDateString(), date: d, cents: 0, orders: 0 };
  });
  for (const o of paidRecent) {
    const day = days.find((d) => d.key === o.paidAt!.toDateString());
    if (day) {
      day.cents += o.totalCents;
      day.orders += 1;
    }
  }
  const revenue = monthAgg._sum.totalCents ?? 0;
  const ticket = monthAgg._count ? Math.round(revenue / monthAgg._count) : 0;

  const tiles = [
    { label: "Faturamento no mês", value: formatBRL(revenue), note: `${monthAgg._count} pedidos pagos`, bg: "bg-lilac-200" },
    { label: "Ticket médio", value: formatBRL(ticket), note: "no mês", bg: "bg-mint-200" },
    { label: "Para preparar", value: String(toPrepare), note: "pagos ou em produção", bg: "bg-pink-200", href: "/admin/pedidos?status=PAID" },
    { label: "Aguardando pagamento", value: String(awaitingPayment), note: `${published} produtos publicados`, bg: "bg-white", href: "/admin/pedidos?status=PENDING_PAYMENT" },
  ];

  return (
    <>
      <PageHeader
        title="Visão geral"
        subtitle={new Intl.DateTimeFormat("pt-BR", { dateStyle: "full" }).format(now)}
        action={
          <Link href="/admin/produtos/novo" className="btn btn-primary">
            + Novo produto
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <>
              <p className="text-xs font-bold text-plum-soft md:text-sm">{t.label}</p>
              <p className="mt-1 font-display text-2xl font-semibold tracking-tight md:mt-2 md:text-4xl">{t.value}</p>
              <p className="mt-1 text-xs text-plum-soft md:text-sm">{t.note}</p>
            </>
          );
          const cls = `rounded-3xl border-2 border-plum p-4 md:p-5 ${t.bg}`;
          return t.href ? (
            <Link key={t.label} href={t.href} className={`${cls} transition-transform hover:-translate-y-0.5 hover:shadow-pop-sm`}>
              {body}
            </Link>
          ) : (
            <div key={t.label} className={cls}>
              {body}
            </div>
          );
        })}
      </div>

      <Panel title={`Faturamento — últimos ${DAYS} dias`} className="mt-6">
        <RevenueChart
          data={days.map((d) => ({
            label: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(d.date),
            weekday: new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(d.date),
            cents: d.cents,
            orders: d.orders,
          }))}
        />
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel
          title="Pedidos recentes"
          action={
            <Link href="/admin/pedidos" className="text-sm font-bold underline decoration-dotted underline-offset-4">
              Ver todos
            </Link>
          }
        >
          {recentOrders.length === 0 ? (
            <Empty>Nenhum pedido ainda. Eles aparecem aqui assim que chegarem.</Empty>
          ) : (
            <ul className="divide-y divide-plum/10">
              {recentOrders.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/pedidos/${o.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:bg-paper/60">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{o.customerName}</p>
                      <p className="text-sm text-plum-soft">
                        {o.code} · {formatDate(o.createdAt)}
                      </p>
                    </div>
                    <StatusChip map={ORDER_STATUS} value={o.status} />
                    <span className="w-24 text-right font-black">{formatBRL(o.totalCents)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Estoque baixo">
          {lowStock.length === 0 ? (
            <Empty>Tudo certo com o estoque de pronta entrega. 🧶</Empty>
          ) : (
            <ul className="divide-y divide-plum/10">
              {lowStock.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/produtos/${p.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-paper/60">
                    <span className="font-bold">{p.name}</span>
                    <span className={`chip ${p.stock === 0 ? "bg-rose-100 text-rose-800" : "bg-pink-100 text-pink-700"}`}>
                      {p.stock === 0 ? "Esgotado" : `${p.stock} em estoque`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
