import Link from "next/link";
import { searchProducts, getCategories } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { YarnBall } from "@/components/brand";

export const metadata = { title: "Loja" };

type Search = { q?: string; categoria?: string; filtro?: string; ordem?: string };

const ORDERS: Record<string, { label: string }> = {
  novidades: { label: "Novidades" },
  "menor-preco": { label: "Menor preço" },
  "maior-preco": { label: "Maior preço" },
  nome: { label: "Nome (A–Z)" },
};

const FILTERS: Record<string, { label: string }> = {
  "pronta-entrega": { label: "Pronta entrega" },
  "sob-encomenda": { label: "Sob encomenda" },
  promocao: { label: "Promoção" },
};

function buildHref(current: Search, patch: Partial<Search>) {
  const next = { ...current, ...patch };
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v) params.set(k, v);
  const qs = params.toString();
  return qs ? `/loja?${qs}` : "/loja";
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = (sp.q?.trim() ?? "").slice(0, 80);
  const order = ORDERS[sp.ordem ?? ""] ?? ORDERS.novidades;
  const filter = FILTERS[sp.filtro ?? ""];

  const [categories, products] = await Promise.all([
    getCategories(),
    searchProducts({
      q,
      categoria: sp.categoria ?? "",
      filtro: filter ? sp.filtro! : "",
      ordem: ORDERS[sp.ordem ?? ""] ? sp.ordem! : "novidades",
    }),
  ]);
  const activeCategory = categories.find((c) => c.slug === sp.categoria);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 md:pt-12">
      <header className="relative mb-5 overflow-hidden rounded-[2rem] border-2 border-plum bg-lilac-200 px-5 py-6 md:mb-10 md:rounded-[2.5rem] md:px-12 md:py-14">
        <div className="knit absolute inset-0" />
        <YarnBall className="absolute -right-6 -bottom-8 size-28 rotate-12 opacity-80 md:size-40" fill="var(--color-lilac-400)" />
        <div className="relative">
          <span className="eyebrow">A turma toda</span>
          <h1 className="mt-1 font-display text-4xl font-medium tracking-tight md:mt-2 md:text-6xl">
            {activeCategory ? activeCategory.name : filter ? filter.label : "Loja"}
          </h1>
          {activeCategory?.description && <p className="mt-2 max-w-xl text-sm text-plum-soft md:mt-3 md:text-base">{activeCategory.description}</p>}
          <form action="/loja" className="mt-4 flex max-w-lg gap-2 md:mt-6" role="search">
            {sp.categoria && <input type="hidden" name="categoria" value={sp.categoria} />}
            {sp.filtro && <input type="hidden" name="filtro" value={sp.filtro} />}
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Buscar um bichinho…"
              className="input border-plum bg-cream py-2.5 md:py-3"
              aria-label="Buscar"
              enterKeyHint="search"
            />
            <button className="btn btn-dark shrink-0 px-4 md:px-6">Buscar</button>
          </form>
        </div>
      </header>

      {/* Filtros: no celular, linhas com rolagem lateral; no desktop, quebram normalmente */}
      <div className="-mx-4 mb-4 flex flex-col gap-2 sm:-mx-6 md:mx-0 md:mb-8 md:gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="scroll-row gap-2 px-4 py-1 sm:px-6 md:flex-wrap md:px-0">
          <FilterPill href={buildHref(sp, { categoria: undefined })} active={!sp.categoria}>
            Todas
          </FilterPill>
          {categories.map((c) => (
            <FilterPill key={c.id} href={buildHref(sp, { categoria: c.slug })} active={sp.categoria === c.slug}>
              {c.name}
            </FilterPill>
          ))}
        </div>
        <div className="scroll-row gap-2 px-4 py-1 sm:px-6 md:flex-wrap md:px-0">
          {Object.entries(FILTERS).map(([key, f]) => (
            <FilterPill
              key={key}
              href={buildHref(sp, { filtro: sp.filtro === key ? undefined : key })}
              active={sp.filtro === key}
              tone="mint"
            >
              {f.label}
            </FilterPill>
          ))}
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3 md:mb-6">
        <p className="text-sm font-bold text-plum-soft">
          {products.length} {products.length === 1 ? "bichinho" : "bichinhos"}
          {q && <> para “{q}”</>}
        </p>
        <details className="group relative">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border-2 border-plum bg-white px-4 py-2 text-sm font-bold">
            <span className="text-plum-soft">Ordenar:</span> {order.label}
            <svg viewBox="0 0 24 24" className="size-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-2xl border-2 border-plum bg-white shadow-pop">
            {Object.entries(ORDERS).map(([key, o]) => (
              <Link key={key} href={buildHref(sp, { ordem: key })} className="block px-4 py-3 text-sm font-semibold hover:bg-lilac-100">
                {o.label}
              </Link>
            ))}
          </div>
        </details>
      </div>

      {products.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <div className="card stitch grid place-items-center gap-3 p-14 text-center">
          <YarnBall className="size-16" />
          <p className="font-display text-2xl italic">Nenhum bichinho por aqui…</p>
          <Link href="/loja" className="btn btn-primary btn-sm mt-2">
            Limpar filtros
          </Link>
        </div>
      )}
    </div>
  );
}

function FilterPill({
  href,
  active,
  children,
  tone = "lilac",
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
  tone?: "lilac" | "mint";
}) {
  const activeBg = tone === "mint" ? "bg-mint-300" : "bg-lilac-300";
  return (
    <Link
      href={href}
      className={`rounded-full border-2 px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${
        active ? `border-plum ${activeBg} shadow-pop-sm` : "border-plum/15 bg-white hover:border-plum"
      }`}
    >
      {children}
    </Link>
  );
}
