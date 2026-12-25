import { formatBRL } from "@/lib/format";

/** Resumo de valores. `shipping = null` → frete ainda não calculado. */
export function Summary({ subtotal, shipping, total, shippingHint }: { subtotal: number; shipping: number | null; total: number; shippingHint?: string }) {
  return (
    <dl className="mt-5 space-y-2 text-[0.95rem]">
      <div className="flex justify-between">
        <dt className="text-plum-soft">Subtotal</dt>
        <dd className="font-bold">{formatBRL(subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-plum-soft">Frete</dt>
        <dd className="text-right font-bold">
          {shipping == null ? (
            <span className="font-semibold text-plum-soft">{shippingHint ?? "informe o CEP"}</span>
          ) : shipping === 0 ? (
            <span className="text-mint-600">Grátis</span>
          ) : (
            formatBRL(shipping)
          )}
        </dd>
      </div>
      <div className="flex justify-between border-t-2 border-dashed border-plum/20 pt-3 text-lg">
        <dt className="font-bold">Total</dt>
        <dd className="font-black">{formatBRL(total)}</dd>
      </div>
    </dl>
  );
}
