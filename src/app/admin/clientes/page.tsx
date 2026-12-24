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
          <div className="-mx-2 overflow-x-auto">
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
        )}
      </Panel>
    </>
  );
}
