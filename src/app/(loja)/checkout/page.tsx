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
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:pt-12">
      <Link href="/carrinho" className="text-sm font-bold text-plum-soft hover:text-plum">
        ← Voltar para a sacola
      </Link>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-tight md:text-5xl">Finalizar compra</h1>

      {/* Celular: resumo recolhível no topo */}
      <details className="group mt-5 rounded-3xl border-2 border-plum bg-white lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
          <span className="font-bold">
            {cart.lines.reduce((n, l) => n + l.quantity, 0)} {cart.lines.length === 1 && cart.lines[0].quantity === 1 ? "item" : "itens"} ·{" "}
            <span className="text-plum-soft underline decoration-dotted underline-offset-4 group-open:hidden">ver resumo</span>
            <span className="hidden text-plum-soft underline decoration-dotted underline-offset-4 group-open:inline">esconder</span>
          </span>
          <span className="text-lg font-black">{formatBRL(cart.totalCents)}</span>
        </summary>
        <div className="border-t-2 border-dashed border-plum/15 px-4 pb-4">
          <ul className="mt-3 space-y-3">
            {cart.lines.map((l) => (
              <li key={l.productId} className="flex items-center gap-3">
                <ProductImage src={l.imageUrl} alt={l.name} seed={l.slug} className="size-12 shrink-0 rounded-xl" sizes="48px" />
                <p className="min-w-0 flex-1 truncate font-bold">{l.name}</p>
                <span className="text-sm text-plum-soft">
                  {l.quantity} × {formatBRL(l.priceCents)}
                </span>
              </li>
            ))}
          </ul>
          <Summary subtotal={cart.subtotalCents} shipping={cart.shippingCents} total={cart.totalCents} />
        </div>
      </details>

      <div className="mt-6 grid gap-8 md:mt-10 lg:grid-cols-[1fr_380px]">
        <CheckoutForm defaults={defaults} email={user.email} demo={paymentsMode() === "DEMO"} />

        <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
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
