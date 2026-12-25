import Link from "next/link";
import { getCartDetails } from "@/lib/cart";
import { formatBRL } from "@/lib/format";
import { updateCartItem } from "@/actions/cart";
import { ProductImage } from "@/components/product-image";
import { YarnBall } from "@/components/brand";
import { Summary } from "@/components/order-summary";
import { ShippingEstimator } from "@/components/checkout-shipping";
import { Select } from "@/components/ui/select";

export const metadata = { title: "Sacola" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const cart = await getCartDetails();

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-12 text-center sm:px-6 md:pt-20">
        <YarnBall className="mx-auto size-24 animate-float" />
        <h1 className="mt-6 font-display text-4xl font-medium tracking-tight md:text-5xl">Sua sacola está vazia</h1>
        <p className="mt-3 text-plum-soft">Tem um monte de bichinho esperando um colo. Bora conhecer?</p>
        <Link href="/loja" className="btn btn-dark mt-8">
          Ir para a loja
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:pt-12">
      <h1 className="font-display text-4xl font-medium tracking-tight md:text-5xl">Sua sacola</h1>

      <div className="mt-6 grid gap-6 md:mt-10 md:gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-4">
          {cart.lines.map((line) => (
            <li key={line.productId} className="card flex gap-4 p-3 sm:p-4">
              <Link href={`/produto/${line.slug}`} className="shrink-0">
                <ProductImage src={line.imageUrl} alt={line.name} seed={line.slug} className="size-24 rounded-2xl sm:size-28" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link href={`/produto/${line.slug}`} className="font-display text-xl font-semibold hover:underline">
                      {line.name}
                    </Link>
                    <p className="text-sm text-plum-soft">
                      {line.madeToOrder ? `Sob encomenda · ${line.productionDays} dias úteis` : "Pronta entrega"}
                    </p>
                  </div>
                  <span className="shrink-0 font-black">{formatBRL(line.priceCents * line.quantity)}</span>
                </div>
                {line.problem && <p className="mt-2 text-sm font-bold text-rose-700">⚠ {line.problem}</p>}
                <div className="mt-auto flex items-center gap-3 pt-3">
                  <form action={updateCartItem} className="flex items-center gap-2">
                    <input type="hidden" name="productId" value={line.productId} />
                    {/* escolher a quantidade já atualiza a sacola */}
                    <Select
                      name="quantity"
                      submitOnChange
                      defaultValue={String(line.quantity)}
                      className="w-24"
                      buttonClassName="py-2"
                      ariaLabel={`Quantidade de ${line.name}`}
                      options={Array.from(
                        { length: Math.min(20, Number.isFinite(line.available) ? Math.max(line.available, line.quantity) : 20) },
                        (_, i) => ({ value: String(i + 1), label: String(i + 1) }),
                      )}
                    />
                  </form>
                  <form action={updateCartItem} className="ml-auto">
                    <input type="hidden" name="productId" value={line.productId} />
                    <input type="hidden" name="quantity" value="0" />
                    <button className="text-sm font-bold text-plum-soft hover:text-rose-700">Remover</button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-6 shadow-pop-lg">
            <h2 className="font-display text-2xl font-semibold">Resumo</h2>
            <Summary subtotal={cart.subtotalCents} shipping={null} total={cart.subtotalCents} shippingHint="calcule abaixo" />
            <ShippingEstimator />
            {cart.missingForFreeShipping > 0 && (
              <div className="mt-4 rounded-2xl bg-mint-100 p-3 text-sm">
                Faltam <strong>{formatBRL(cart.missingForFreeShipping)}</strong> para o frete grátis!
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-mint-500"
                    style={{ width: `${Math.min(100, (cart.subtotalCents / cart.freeShippingMin) * 100)}%` }}
                  />
                </div>
              </div>
            )}
            {cart.maxProductionDays > 0 && (
              <p className="mt-4 text-sm text-plum-soft">
                Sua sacola tem itens sob encomenda: o envio acontece em até <strong>{cart.maxProductionDays} dias úteis</strong> após o pagamento.
              </p>
            )}
            {cart.hasProblems ? (
              <p className="mt-6 rounded-2xl bg-rose-50 p-3 text-sm font-bold text-rose-800">
                Ajuste os itens marcados para continuar.
              </p>
            ) : (
              <Link href="/checkout" className="btn btn-dark mt-6 w-full text-lg">
                Finalizar compra
              </Link>
            )}
            <Link href="/loja" className="mt-3 block text-center text-sm font-bold underline decoration-dotted underline-offset-4">
              Continuar comprando
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
