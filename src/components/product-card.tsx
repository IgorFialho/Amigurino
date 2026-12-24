import Link from "next/link";
import { formatBRL } from "@/lib/format";
import { ProductImage } from "./product-image";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  madeToOrder: boolean;
  productionDays: number;
  category?: { name: string } | null;
  images: { url: string; alt: string | null }[];
};

export function ProductCard({
  product,
  index = 0,
  priority = false,
}: {
  product: ProductCardData;
  index?: number;
  priority?: boolean;
}) {
  const img = product.images[0];
  const discount =
    product.compareAtCents && product.compareAtCents > product.priceCents
      ? Math.round((1 - product.priceCents / product.compareAtCents) * 100)
      : 0;
  const soldOut = !product.madeToOrder && product.stock <= 0;
  const lowStock = !product.madeToOrder && product.stock > 0 && product.stock <= 2;
  const tilt = ["md:hover:-rotate-1", "md:hover:rotate-1"][index % 2];

  return (
    <Link
      href={`/produto/${product.slug}`}
      className={`group relative flex min-w-0 flex-col rounded-[1.5rem] border-2 border-plum bg-white p-1.5 transition-all duration-200 active:scale-[0.98] sm:rounded-[2rem] sm:p-2.5 md:hover:-translate-y-1.5 md:hover:shadow-pop-lg ${tilt}`}
    >
      <div className="relative">
        <ProductImage
          src={img?.url}
          alt={img?.alt || product.name}
          seed={product.slug}
          priority={priority}
          className={`aspect-[4/5] rounded-[1.2rem] sm:rounded-[1.5rem] ${soldOut ? "opacity-60 grayscale" : ""}`}
          imgClassName="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1 sm:top-3 sm:left-3 sm:gap-1.5 [&>span]:px-2 [&>span]:py-0.5 [&>span]:text-[0.65rem] sm:[&>span]:px-3 sm:[&>span]:py-1 sm:[&>span]:text-xs">
          {discount > 0 && <span className="chip -rotate-3 border-2 border-plum bg-pink-300 text-plum">-{discount}%</span>}
          {product.madeToOrder && <span className="chip rotate-2 border-2 border-plum bg-mint-200 text-plum">Sob encomenda</span>}
          {lowStock && <span className="chip -rotate-2 border-2 border-plum bg-lilac-200 text-plum">Últimas unidades</span>}
          {soldOut && <span className="chip border-2 border-plum bg-white text-plum">Esgotado</span>}
        </div>
        <span className="absolute right-3 bottom-3 hidden size-11 translate-y-2 md:grid place-items-center rounded-full border-2 border-plum bg-cream opacity-0 shadow-pop-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-2 pt-2.5 pb-1.5 sm:gap-1 sm:px-2.5 sm:pt-3.5 sm:pb-2">
        {product.category && (
          <span className="truncate text-[0.62rem] font-extrabold tracking-[0.14em] text-plum-soft uppercase sm:text-[0.7rem] sm:tracking-[0.18em]">
            {product.category.name}
          </span>
        )}
        <h3 className="font-display text-[1.05rem] leading-tight font-semibold sm:text-xl sm:text-balance">{product.name}</h3>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <span className="text-base font-black sm:text-lg">{formatBRL(product.priceCents)}</span>
          {discount > 0 && <span className="text-xs text-plum-soft line-through sm:text-sm">{formatBRL(product.compareAtCents!)}</span>}
        </div>
      </div>
    </Link>
  );
}
