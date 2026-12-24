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
    <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
      <header className="relative mb-10 overflow-hidden rounded-[2.5rem] border-2 border-plum bg-lilac-200 px-6 py-10 md:px-12 md:py-14">
        <div className="knit absolute inset-0" />
        <YarnBall className="absolute -right-6 -bottom-8 size-40 rotate-12 opacity-80" fill="var(--color-lilac-400)" />
        <div className="relative">
          <span className="eyebrow">A turma toda</span>
          <h1 className="mt-2 font-display text-5xl font-medium tracking-tight md:text-6xl">
            {activeCategory ? activeCategory.name : filter ? filter.label : "Loja"}
          </h1>
          {activeCategory?.description && <p className="mt-3 max-w-xl text-plum-soft">{activeCategory.description}</p>}
          <form action="/loja" className="mt-6 flex max-w-lg gap-2">
            {sp.categoria && <input type="hidden" name="categoria" value={sp.categoria} />}
            {sp.filtro && <input type="hidden" name="filtro" value={sp.filtro} />}
            <input name="q" defaultValue={q} placeholder="Buscar um bichinho…" className="input border-plum bg-cream" aria-label="Buscar" />
            <button className="btn btn-dark shrink-0">Buscar</button>
          </form>
        </div>
      </header>

      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <FilterPill href={buildHref(sp, { categoria: undefined })} active={!sp.categoria}>
            Todas
          </FilterPill>
          {categories.map((c) => (
            <FilterPill key={c.id} href={buildHref(sp, { categoria: c.slug })} active={sp.categoria === c.slug}>
              {c.name}
            </FilterPill>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {Object.entries(FILTERS).map(([key, f]) => (
            <FilterPill
              key={key}
              href={buildHref(sp, { filtro: sp.filtro === key ? undefined : key })}
              active={sp.filtro === key}
              tone="sage"
            >
              {f.label}
            </FilterPill>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-plum/20 sm:block" />
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border-2 border-plum bg-white px-4 py-2 text-sm font-bold">
              {order.label}
              <svg viewBox="0 0 24 24" className="size-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-2xl border-2 border-plum bg-white shadow-pop">
              {Object.entries(ORDERS).map(([key, o]) => (
                <Link key={key} href={buildHref(sp, { ordem: key })} className="block px-4 py-2.5 text-sm font-semibold hover:bg-lilac-100">
                  {o.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>

      <p className="mb-6 text-sm font-bold text-plum-soft">
        {products.length} {products.length === 1 ? "bichinho encontrado" : "bichinhos encontrados"}
        {q && <> para “{q}”</>}
      </p>

      {products.length ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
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
  tone?: "lilac" | "sage";
}) {
  const activeBg = tone === "sage" ? "bg-sage-300" : "bg-lilac-300";
  return (
    <Link
      href={href}
      className={`rounded-full border-2 px-4 py-2 text-sm font-bold transition-colors ${
        active ? `border-plum ${activeBg} shadow-pop-sm` : "border-plum/15 bg-white hover:border-plum"
      }`}
    >
      {children}
    </Link>
  );
}
