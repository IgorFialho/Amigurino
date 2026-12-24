"use client";

import { useState } from "react";
import { ProductImage } from "./product-image";

export function ProductGallery({
  images,
  name,
  seed,
}: {
  images: { id: string; url: string; alt: string | null }[];
  name: string;
  seed: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div className="flex flex-col gap-4 lg:sticky lg:top-28 lg:self-start">
      <div className="rounded-[2.25rem] border-2 border-plum bg-white p-3 shadow-pop-lg">
        <ProductImage
          src={current?.url}
          alt={current?.alt || name}
          seed={seed}
          className="aspect-[4/5] rounded-[1.75rem]"
          sizes="(min-width: 1024px) 640px, 95vw"
          priority
        />
      </div>
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActive(i)}
              className={`size-20 shrink-0 overflow-hidden rounded-2xl border-2 transition-all ${
                i === active ? "border-plum shadow-pop-sm" : "border-plum/15 opacity-70 hover:opacity-100"
              }`}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === active}
            >
              <ProductImage src={img.url} alt="" seed={seed} className="size-full" sizes="80px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
