import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUS, formatBRL, formatDate } from "@/lib/format";
import { logout } from "@/actions/auth";
import { ProductImage } from "@/components/product-image";
import { YarnBall } from "@/components/brand";

export const metadata = { title: "Minha conta" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/conta");
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: { take: 3 } },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pt-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">Minha conta</span>
          <h1 className="mt-2 font-display text-5xl font-medium tracking-tight">Oi, {user.name.split(" ")[0]}!</h1>
          <p className="mt-2 text-plum-soft">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.role === "ADMIN" && (
            <Link href="/admin" className="btn btn-sage btn-sm">
              Painel administrativo
            </Link>
          )}
          <form action={logout}>
            <button className="btn btn-light btn-sm">Sair</button>
          </form>
        </div>
      </div>

      <h2 className="mt-12 mb-5 font-display text-3xl font-medium">Meus pedidos</h2>
      {orders.length === 0 ? (
        <div className="card stitch grid place-items-center gap-3 p-12 text-center">
          <YarnBall className="size-14" />
          <p className="font-display text-2xl italic">Nenhum pedido ainda.</p>
          <Link href="/loja" className="btn btn-primary btn-sm mt-2">
            Escolher um bichinho
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => {
            const st = ORDER_STATUS[o.status];
            return (
              <li key={o.id}>
                <Link
                  href={`/pedido/${o.code}`}
                  className="card flex flex-wrap items-center gap-4 p-4 transition-all hover:-translate-y-0.5 hover:shadow-pop sm:p-5"
                >
                  <div className="flex -space-x-3">
                    {o.items.map((i) => (
                      <ProductImage key={i.id} src={i.imageUrl} alt={i.name} seed={i.name} className="size-14 rounded-2xl border-2 border-white" />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{o.code}</p>
                    <p className="text-sm text-plum-soft">{formatDate(o.createdAt)}</p>
                  </div>
                  <span className={`chip ${st?.tone}`}>{st?.label ?? o.status}</span>
                  <span className="w-28 text-right font-black">{formatBRL(o.totalCents)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
