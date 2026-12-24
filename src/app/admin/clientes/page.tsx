import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatBRL, formatDate } from "@/lib/format";
import { toggleAdmin } from "@/actions/admin";
import { PageHeader, Panel, Empty } from "@/components/admin/ui";
import { SubmitButton } from "@/components/submit-button";

export const metadata = { title: "Clientes" };

const PAID = ["PAID", "IN_PRODUCTION", "SHIPPED", "DELIVERED"];

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireAdmin();
  const { q = "" } = await searchParams;
  const users = await db.user.findMany({
    where: q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { orders: { where: { status: { in: PAID } }, select: { totalCents: true } } },
  });

  return (
    <>
      <PageHeader title="Clientes" subtitle={`${users.length} pessoa(s) cadastradas`} />
      <form className="mb-4 flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder="Nome ou e-mail…" className="input py-2" />
        <button className="btn btn-light btn-sm">Buscar</button>
      </form>
      <Panel>
        {users.length === 0 ? (
          <Empty>Nenhum cliente encontrado.</Empty>
        ) : (
          <>
            {/* Celular: lista em cartões */}
            <ul className="-my-1 divide-y divide-plum/10 md:hidden">
              {users.map((u) => (
                <li key={u.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold">
                        {u.name}
                        {u.role === "ADMIN" && <span className="chip ml-2 bg-lilac-200">admin</span>}
                      </p>
                      <p className="truncate text-sm text-plum-soft">{u.email}</p>
                      {u.phone && <p className="text-xs text-plum-soft">{u.phone}</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-black tabular-nums">{formatBRL(u.orders.reduce((s, o) => s + o.totalCents, 0))}</p>
                      <p className="text-xs text-plum-soft">{u.orders.length} pedido(s)</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="-mx-2 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="text-xs tracking-wider text-plum-soft uppercase">
                  <th className="px-2 pb-3 font-extrabold">Nome</th>
                  <th className="px-2 pb-3 font-extrabold">Contato</th>
                  <th className="px-2 pb-3 font-extrabold">Desde</th>
                  <th className="px-2 pb-3 text-right font-extrabold">Pedidos pagos</th>
                  <th className="px-2 pb-3 text-right font-extrabold">Total gasto</th>
                  <th className="px-2 pb-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/10">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-2 py-3 font-bold">
                      {u.name}
                      {u.role === "ADMIN" && <span className="chip ml-2 bg-lilac-200">admin</span>}
                    </td>
                    <td className="px-2 py-3">
                      <span className="block">{u.email}</span>
                      <span className="text-xs text-plum-soft">{u.phone}</span>
                    </td>
                    <td className="px-2 py-3 text-plum-soft">{formatDate(u.createdAt)}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{u.orders.length}</td>
                    <td className="px-2 py-3 text-right font-black tabular-nums">
                      {formatBRL(u.orders.reduce((s, o) => s + o.totalCents, 0))}
                    </td>
                    <td className="px-2 py-3 text-right">
                      {u.id !== me.id && (
                        <form action={toggleAdmin}>
                          <input type="hidden" name="id" value={u.id} />
                          <SubmitButton
                            className="text-xs font-bold underline decoration-dotted underline-offset-4"
                            pendingText="…"
                            confirm={
                              u.role === "ADMIN"
                                ? `Remover o acesso ao painel de ${u.name}?`
                                : `Dar acesso total ao painel para ${u.name}?`
                            }
                          >
                            {u.role === "ADMIN" ? "Remover admin" : "Tornar admin"}
                          </SubmitButton>
                        </form>
                      )}
                    </td>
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
