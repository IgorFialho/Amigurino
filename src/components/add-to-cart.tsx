"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { addToCart, type CartActionState } from "@/actions/cart";
import { SubmitButton } from "./submit-button";

export function AddToCart({ productId, maxQty }: { productId: string; maxQty: number }) {
  const [state, action] = useActionState<CartActionState, FormData>(addToCart, null);
  const [qty, setQty] = useState(1);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="quantity" value={qty} />
      <div className="flex flex-wrap items-stretch gap-3">
        <div className="flex items-center rounded-full border-2 border-plum bg-white">
          <button
            type="button"
            className="grid size-12 place-items-center rounded-full text-xl font-black hover:bg-lilac-100 disabled:opacity-30"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Diminuir quantidade"
          >
            −
          </button>
          <span className="w-8 text-center text-lg font-black" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            className="grid size-12 place-items-center rounded-full text-xl font-black hover:bg-lilac-100 disabled:opacity-30"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty}
            aria-label="Aumentar quantidade"
          >
            +
          </button>
        </div>
        <SubmitButton className="btn btn-dark flex-1 text-lg" pendingText="Colocando na sacola…">
          Adicionar à sacola
        </SubmitButton>
      </div>
      {state?.error && (
        <p role="alert" className="rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <div
          key={state.at}
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-plum bg-mint-200 px-4 py-3 animate-wiggle"
        >
          <span className="font-bold">🧶 Na sacola! Ele já está te esperando.</span>
          <Link href="/carrinho" className="btn btn-light btn-sm">
            Ver sacola
          </Link>
        </div>
      )}
    </form>
  );
}
