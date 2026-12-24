"use client";

import { useOptimistic } from "react";
import { quickUpdateProduct } from "@/actions/admin";
import { MAX_FEATURED } from "@/lib/format";
import { alertDialog } from "../ui/dialog";

/**
 * Estrela desenhada em SVG (o emoji ⭐ muda de cor/estilo conforme o navegador — no Safari
 * não ficava amarela). Amarela = destaque; contorno cinza = sem destaque.
 */
export function StarIcon({ on, className = "size-6" }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.8l2.83 5.73 6.33.92-4.58 4.46 1.08 6.3L12 17.24l-5.66 2.97 1.08-6.3L2.84 9.45l6.33-.92L12 2.8z"
        fill={on ? "#fbc02d" : "none"}
        stroke={on ? "var(--color-plum)" : "color-mix(in oklab, var(--color-plum) 28%, transparent)"}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Liga/desliga o destaque na hora (a estrela muda antes mesmo do servidor responder).
 * Com o limite de destaques atingido, as estrelas apagadas ficam travadas.
 */
export function FeaturedToggle({ id, featured, limitReached }: { id: string; featured: boolean; limitReached: boolean }) {
  const [on, setOn] = useOptimistic(featured);
  const locked = !on && limitReached;
  const label = on
    ? "Remover dos destaques"
    : locked
      ? `Limite de ${MAX_FEATURED} destaques — tire a estrela de outro produto primeiro`
      : "Destacar na página inicial";
  return (
    <form
      action={async (formData) => {
        setOn(!on);
        const res = await quickUpdateProduct(formData);
        if (res?.error) await alertDialog(res.error, { title: "Limite de destaques" });
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value="featured" />
      <input type="hidden" name="value" value={String(!on)} />
      <button
        disabled={locked}
        className="grid size-9 place-items-center rounded-full transition-transform enabled:hover:scale-125 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={label}
        aria-pressed={on}
        title={label}
      >
        <StarIcon on={on} />
      </button>
    </form>
  );
}
