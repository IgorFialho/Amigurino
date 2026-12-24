import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCartDetails } from "@/lib/cart";
import { db } from "@/lib/db";
import { formatBRL } from "@/lib/format";
import { paymentsMode } from "@/lib/payments";
import { CheckoutForm } from "@/components/checkout-form";
import { ProductImage } from "@/components/product-image";
import { Summary } from "@/components/order-summary";

export const metadata = { title: "Finalizar compra" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const cart = await getCartDetails();
  if (cart.lines.length === 0) redirect("/carrinho");
  if (cart.hasProblems) redirect("/carrinho");

  const lastOrder = await db.order.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const defaults = {
    customerName: lastOrder?.customerName ?? user.name,
    customerPhone: lastOrder?.customerPhone ?? user.phone ?? "",
    cep: lastOrder?.cep ?? "",
    street: lastOrder?.street ?? "",
    number: lastOrder?.number ?? "",
    complement: lastOrder?.complement ?? "",
    district: lastOrder?.district ?? "",
    city: lastOrder?.city ?? "",
    state: lastOrder?.state ?? "",
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
      <Link href="/carrinho" className="text-sm font-bold text-plum-soft hover:text-plum">
        ← Voltar para a sacola
      </Link>
      <h1 className="mt-3 font-display text-5xl font-medium tracking-tight">Finalizar compra</h1>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <CheckoutForm defaults={defaults} email={user.email} demo={paymentsMode() === "DEMO"} />

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-6">
            <h2 className="font-display text-2xl font-semibold">Seu pedido</h2>
            <ul className="mt-4 space-y-3">
              {cart.lines.map((l) => (
                <li key={l.productId} className="flex items-center gap-3">
                  <ProductImage src={l.imageUrl} alt={l.name} seed={l.slug} className="size-14 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{l.name}</p>
                    <p className="text-sm text-plum-soft">
                      {l.quantity} × {formatBRL(l.priceCents)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <Summary subtotal={cart.subtotalCents} shipping={cart.shippingCents} total={cart.totalCents} />
            {cart.maxProductionDays > 0 && (
              <p className="mt-4 text-sm text-plum-soft">
                Itens sob encomenda: envio em até <strong>{cart.maxProductionDays} dias úteis</strong> após o pagamento.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
