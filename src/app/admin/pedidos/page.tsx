import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ORDER_STATUS, formatBRL, formatDate } from "@/lib/format";
import { PageHeader, Panel, StatusChip, Empty } from "@/components/admin/ui";

export const metadata = { title: "Pedidos" };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status = "", q = "" } = await searchParams;
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { code: { contains: q, mode: "insensitive" } },
            { customerName: { contains: q, mode: "insensitive" } },
            { customerEmail: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [orders, counts] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { _count: { select: { items: true } } } }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countFor = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <PageHeader title="Pedidos" subtitle="Acompanhe pagamentos, produção e envios." />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="scroll-row -mx-4 gap-2 px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Tab href="/admin/pedidos" active={!status}>
            Todos
          </Tab>
          {Object.entries(ORDER_STATUS).map(([key, s]) => (
            <Tab key={key} href={`/admin/pedidos?status=${key}`} active={status === key}>
              {s.label} ({countFor(key)})
            </Tab>
          ))}
        </div>
        <form className="flex w-full gap-2 sm:w-auto">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Código, nome ou e-mail…" className="input py-2" />
          <button className="btn btn-light btn-sm">Buscar</button>
        </form>
      </div>

      <Panel>
        {orders.length === 0 ? (
          <Empty>Nenhum pedido encontrado.</Empty>
        ) : (
          <>
            {/* Celular: lista em cartões */}
            <ul className="-my-1 divide-y divide-plum/10 md:hidden">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/pedidos/${o.id}`} className="block py-3 active:bg-paper">
                    <span className="flex items-center justify-between gap-3">
                      <span className="truncate font-bold">{o.customerName}</span>
                      <span className="font-black tabular-nums">{formatBRL(o.totalCents)}</span>
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-3 text-xs text-plum-soft">
                      <span>
                        {o.code} · {formatDate(o.createdAt)}
                      </span>
                      <StatusChip map={ORDER_STATUS} value={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="-mx-2 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="text-xs tracking-wider text-plum-soft uppercase">
                  <th className="px-2 pb-3 font-extrabold">Pedido</th>
                  <th className="px-2 pb-3 font-extrabold">Cliente</th>
                  <th className="px-2 pb-3 font-extrabold">Data</th>
                  <th className="px-2 pb-3 font-extrabold">Status</th>
                  <th className="px-2 pb-3 text-right font-extrabold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/10">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-paper/50">
                    <td className="px-2 py-3">
                      <Link href={`/admin/pedidos/${o.id}`} className="font-bold underline decoration-dotted underline-offset-4">
                        {o.code}
                      </Link>
                      <span className="block text-xs text-plum-soft">
                        {o._count.items} {o._count.items === 1 ? "item" : "itens"}
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <span className="block font-bold">{o.customerName}</span>
                      <span className="text-xs text-plum-soft">
                        {o.city}/{o.state}
                      </span>
                    </td>
                    <td className="px-2 py-3 text-plum-soft">{formatDate(o.createdAt)}</td>
                    <td className="px-2 py-3">
                      <StatusChip map={ORDER_STATUS} value={o.status} />
                    </td>
                    <td className="px-2 py-3 text-right font-black tabular-nums">{formatBRL(o.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Panel>
    </>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold whitespace-nowrap ${active ? "border-plum bg-lilac-300" : "border-plum/10 bg-white hover:border-plum"}`}
    >
      {children}
    </Link>
  );
}
