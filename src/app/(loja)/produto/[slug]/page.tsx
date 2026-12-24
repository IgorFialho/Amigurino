import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductPage } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";
import { getSettings, whatsappLink } from "@/lib/settings";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { AddToCart } from "@/components/add-to-cart";
import { MobileBuyBar } from "@/components/mobile-buy-bar";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getProductPage(slug))?.product;
  if (!product) return { title: "Produto não encontrado" };
  const cover = product.images.find((i) => i.kind === "IMAGE");
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: { images: cover ? [cover.url] : [] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([getProductPage(slug), getSettings()]);
  if (!data) notFound();
  const { product, related } = data;

  const soldOut = !product.madeToOrder && product.stock <= 0;
  const discount =
    product.compareAtCents && product.compareAtCents > product.priceCents
      ? Math.round((1 - product.priceCents / product.compareAtCents) * 100)
      : 0;
  const wa = whatsappLink(settings, `Oi! Tenho interesse no amigurumi "${product.name}". Dá pra personalizar?`);
  const maxQty = product.madeToOrder ? 20 : Math.min(20, product.stock);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-0 sm:px-6 sm:pt-8">
      <nav className="mb-6 hidden flex-wrap items-center gap-2 text-sm font-semibold text-plum-soft sm:flex" aria-label="Trilha">
        <Link href="/loja" className="hover:text-plum">Loja</Link>
        {product.category && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/loja?categoria=${product.category.slug}`} className="hover:text-plum">
              {product.category.name}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-plum">{product.name}</span>
      </nav>

      <div className="grid gap-6 sm:gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <ProductGallery images={product.images} name={product.name} seed={product.slug} />

        <div className="lg:pt-4">
          <div className="flex flex-wrap gap-2">
            {product.madeToOrder ? (
              <span className="chip border-2 border-plum bg-mint-200">Sob encomenda · {product.productionDays} dias úteis</span>
            ) : soldOut ? (
              <span className="chip border-2 border-plum bg-white">Esgotado</span>
            ) : (
              <span className="chip border-2 border-plum bg-lilac-200">
                Pronta entrega · {product.stock} {product.stock === 1 ? "disponível" : "disponíveis"}
              </span>
            )}
            {discount > 0 && <span className="chip border-2 border-plum bg-pink-300">-{discount}%</span>}
          </div>

          <h1
            className="mt-4 font-display text-4xl leading-[1.02] font-medium tracking-tight text-balance sm:mt-5 sm:text-5xl md:text-6xl"
          >
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3 sm:mt-6">
            <span className="text-3xl font-black sm:text-4xl">{formatBRL(product.priceCents)}</span>
            {discount > 0 && <span className="text-lg text-plum-soft line-through">{formatBRL(product.compareAtCents!)}</span>}
          </div>
          <p className="mt-1 text-sm text-plum-soft">Pix, cartão ou boleto pelo Mercado Pago</p>

          <div className="mt-6 sm:mt-8" id="comprar">
            {soldOut ? (
              <div className="card stitch bg-pink-50 p-6">
                <p className="font-display text-xl italic">Esse aqui já foi adotado!</p>
                <p className="mt-1 text-plum-soft">Mas dá pra encomendar um igualzinho (ou nas suas cores).</p>
                {wa && (
                  <a href={wa} target="_blank" rel="noreferrer" className="btn btn-mint mt-4">
                    Encomendar pelo WhatsApp
                  </a>
                )}
              </div>
            ) : (
              <>
                <AddToCart productId={product.id} maxQty={maxQty} />
                <MobileBuyBar
                  productId={product.id}
                  targetId="comprar"
                  price={formatBRL(product.priceCents)}
                  comparePrice={discount > 0 ? formatBRL(product.compareAtCents!) : null}
                />
              </>
            )}
          </div>

          <div className="mt-8 space-y-4 leading-relaxed sm:mt-10 whitespace-pre-line text-plum-soft">{product.description}</div>

          <dl className="mt-6 grid grid-cols-2 gap-2 sm:mt-8 sm:gap-3">
            {product.size && <Spec label="Tamanho" value={product.size} />}
            {product.materials && <Spec label="Materiais" value={product.materials} />}
            <Spec label="Produção" value={product.madeToOrder ? `${product.productionDays} dias úteis` : "Pronta entrega"} />
            <Spec label="Envio" value="Todo o Brasil" />
          </dl>

          {wa && !soldOut && (
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="mt-8 flex items-center gap-4 rounded-3xl border-2 border-dashed border-plum/30 p-5 transition-colors hover:border-plum hover:bg-mint-50"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-plum bg-mint-300 text-xl">💬</span>
              <span>
                <strong className="block">Quer em outra cor ou tamanho?</strong>
                <span className="text-sm text-plum-soft">Chama no WhatsApp que a gente cria juntos.</span>
              </span>
            </a>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16 md:mt-24">
          <h2 className="mb-6 font-display text-3xl font-medium tracking-tight md:mb-8 md:text-4xl">
            Também vão <em className="squiggle font-semibold">amar</em> você
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border-2 border-plum/10 bg-white px-4 py-3">
      <dt className="text-xs font-extrabold tracking-[0.15em] text-plum-soft uppercase">{label}</dt>
      <dd className="mt-0.5 font-bold">{value}</dd>
    </div>
  );
}
