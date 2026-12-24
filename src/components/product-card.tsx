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
      className={`group relative flex flex-col rounded-[2rem] border-2 border-plum bg-white p-2.5 transition-all duration-200 hover:-translate-y-1.5 hover:shadow-pop-lg ${tilt}`}
    >
      <div className="relative">
        <ProductImage
          src={img?.url}
          alt={img?.alt || product.name}
          seed={product.slug}
          priority={priority}
          className={`aspect-[4/5] rounded-[1.5rem] ${soldOut ? "opacity-60 grayscale" : ""}`}
          imgClassName="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {discount > 0 && <span className="chip -rotate-3 border-2 border-plum bg-caramel-300 text-plum">-{discount}%</span>}
          {product.madeToOrder && <span className="chip rotate-2 border-2 border-plum bg-sage-200 text-plum">Sob encomenda</span>}
          {lowStock && <span className="chip -rotate-2 border-2 border-plum bg-lilac-200 text-plum">Últimas unidades</span>}
          {soldOut && <span className="chip border-2 border-plum bg-white text-plum">Esgotado</span>}
        </div>
        <span className="absolute right-3 bottom-3 grid size-11 translate-y-2 place-items-center rounded-full border-2 border-plum bg-cream opacity-0 shadow-pop-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 px-2.5 pt-3.5 pb-2">
        {product.category && <span className="text-[0.7rem] font-extrabold tracking-[0.18em] text-plum-soft uppercase">{product.category.name}</span>}
        <h3 className="font-display text-xl leading-tight font-semibold text-balance">{product.name}</h3>
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-lg font-black">{formatBRL(product.priceCents)}</span>
          {discount > 0 && <span className="text-sm text-plum-soft line-through">{formatBRL(product.compareAtCents!)}</span>}
        </div>
      </div>
    </Link>
  );
}
