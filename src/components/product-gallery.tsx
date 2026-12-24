"use client";

import { useRef, useState } from "react";
import { videoPoster, videoSrc } from "@/lib/media";
import { ProductImage } from "./product-image";

/**
 * Galeria em carrossel: no celular arrasta com o dedo (scroll-snap) e mostra bolinhas;
 * no desktop, as miniaturas levam à foto escolhida.
 */
export function ProductGallery({
  images,
  name,
  seed,
}: {
  images: { id: string; url: string; alt: string | null; kind?: string }[];
  name: string;
  seed: string;
}) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  function goTo(i: number) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setActive(i);
  }

  // Pausa o vídeo quando a pessoa passa para outra foto
  function pauseOthers(current: number) {
    track.current?.querySelectorAll("video").forEach((v) => {
      if (Number(v.dataset.index) !== current) v.pause();
    });
  }

  const slides = images.length ? images : [{ id: "placeholder", url: "", alt: null }];

  return (
    <div className="-mx-4 flex flex-col gap-3 sm:mx-0 lg:sticky lg:top-28 lg:self-start">
      <div className="relative border-y-2 border-plum bg-white sm:rounded-[2.25rem] sm:border-2 sm:p-3 sm:shadow-pop-lg">
        <div
          ref={track}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] sm:rounded-[1.75rem] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== active) {
              setActive(i);
              pauseOthers(i);
            }
          }}
          aria-roledescription="carrossel"
        >
          {slides.map((img, i) => (
            <div key={img.id} className="w-full shrink-0 snap-center" aria-label={`${img.kind === "VIDEO" ? "Vídeo" : "Foto"} ${i + 1} de ${slides.length}`}>
              {img.kind === "VIDEO" ? (
                <video
                  data-index={i}
                  src={videoSrc(img.url)}
                  poster={videoPoster(img.url)}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-square w-full bg-plum object-cover sm:aspect-[4/5]"
                />
              ) : (
              <ProductImage
                src={img.url || null}
                alt={img.alt || name}
                seed={seed}
                className="aspect-square sm:aspect-[4/5]"
                sizes="(min-width: 1024px) 640px, 100vw"
                priority={i === 0}
              />
              )}
            </div>
          ))}
        </div>

        {slides.length > 1 && (
          <>
            <span className="absolute top-3 right-3 rounded-full bg-plum/80 px-2.5 py-1 text-xs font-bold text-cream sm:hidden">
              {active + 1}/{slides.length}
            </span>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 sm:hidden" aria-hidden="true">
              {slides.map((s, i) => (
                <span
                  key={s.id}
                  className={`h-2 rounded-full border border-plum/40 transition-all ${i === active ? "w-5 bg-plum" : "w-2 bg-white/90"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="hidden gap-3 overflow-x-auto pb-2 sm:flex">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => { goTo(i); pauseOthers(i); }}
              className={`size-20 shrink-0 overflow-hidden rounded-2xl border-2 transition-all ${
                i === active ? "border-plum shadow-pop-sm" : "border-plum/15 opacity-70 hover:opacity-100"
              }`}
              aria-label={`Ver ${img.kind === "VIDEO" ? "vídeo" : "foto"} ${i + 1}`}
              aria-current={i === active}
            >
              {img.kind === "VIDEO" ? (
                <span className="relative block size-full">
                  <ProductImage src={videoPoster(img.url, 200)} alt="" seed={seed} className="size-full" sizes="80px" />
                  <span className="absolute inset-0 grid place-items-center bg-plum/25 text-2xl text-cream">▶</span>
                </span>
              ) : (
                <ProductImage src={img.url} alt="" seed={seed} className="size-full" sizes="80px" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
