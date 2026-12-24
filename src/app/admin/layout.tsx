import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { paymentsMode } from "@/lib/payments";
import { logout } from "@/actions/auth";
import { Logo } from "@/components/brand";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata = { title: { default: "Painel", template: "%s · Painel Amigurino" } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const toPrepare = await db.order.count({ where: { status: { in: ["PAID", "IN_PRODUCTION"] } } });

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-plum text-cream lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 lg:py-5">
          <Logo onDark className="h-8 lg:h-10" />
          <span className="rounded-full bg-lilac-300 px-2 py-0.5 text-[0.65rem] font-black tracking-widest text-plum uppercase">admin</span>
        </div>
        <div className="px-3 pb-3 lg:flex-1">
          <AdminNav pendingOrders={toPrepare} />
        </div>
        <div className="hidden space-y-3 border-t border-white/10 p-5 text-sm lg:block">
          {paymentsMode() === "DEMO" && (
            <p className="rounded-xl bg-pink-300/20 p-3 text-xs text-pink-100">
              Pagamentos em <strong>modo demonstração</strong>. Configure o Mercado Pago no .env para vender de verdade.
            </p>
          )}
          <p className="font-bold">{user.name}</p>
          <div className="flex gap-3">
            <Link href="/" className="text-lilac-300 hover:underline">
              Ver loja ↗
            </Link>
            <form action={logout}>
              <button className="text-lilac-100/70 hover:underline">Sair</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
