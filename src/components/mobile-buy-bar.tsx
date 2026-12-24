"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { addToCart, type CartActionState } from "@/actions/cart";
import { SubmitButton } from "./submit-button";

/**
 * Barra de compra fixa no celular: aparece quando o botão principal
 * ("Adicionar à sacola") sai da tela, logo acima da barra de navegação.
 */
export function MobileBuyBar({
  productId,
  price,
  comparePrice,
  targetId,
}: {
  productId: string;
  price: string;
  comparePrice?: string | null;
  targetId: string;
}) {
  const [state, action] = useActionState<CartActionState, FormData>(addToCart, null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    io.observe(target);
    return () => io.disconnect();
  }, [targetId]);

  return (
    <div
      className={`fixed inset-x-0 z-40 px-3 transition-all duration-300 md:hidden ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
      style={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
      aria-hidden={!visible}
    >
      <form
        action={action}
        className="flex items-center gap-3 rounded-full border-2 border-plum bg-white py-1.5 pr-1.5 pl-5 shadow-pop"
      >
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="quantity" value="1" />
        <div className="min-w-0 flex-1 leading-tight">
          <span className="block text-lg font-black">{price}</span>
          {state?.error ? (
            <span className="block truncate text-xs font-bold text-rose-700">{state.error}</span>
          ) : comparePrice ? (
            <span className="block text-xs text-plum-soft line-through">{comparePrice}</span>
          ) : null}
        </div>
        {state?.ok ? (
          <Link href="/carrinho" className="btn btn-mint btn-sm py-3" tabIndex={visible ? 0 : -1}>
            ✓ Ver sacola
          </Link>
        ) : (
          <SubmitButton className="btn btn-dark btn-sm py-3" pendingText="…" tabIndex={visible ? 0 : -1}>
            Adicionar à sacola
          </SubmitButton>
        )}
      </form>
    </div>
  );
}
