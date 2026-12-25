import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { MAX_FEATURED, PRODUCT_STATUS, formatBRL } from "@/lib/format";
import { PageHeader, Panel, StatusChip, Empty } from "@/components/admin/ui";
import { hasMeasures } from "@/lib/shipping";
import { ProductImage } from "@/components/product-image";
import { FeaturedToggle, StarIcon } from "@/components/admin/featured-toggle";

export const metadata = { title: "Produtos" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "" } = await searchParams;
  const where: Prisma.ProductWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
  };
  const [products, counts, featuredCount] = await Promise.all([
    db.product.findMany({
      where,
      // Ordem fixa (mais novos primeiro): destacar ou mudar status não "pula" o item para o topo
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: { category: true, images: { where: { kind: "IMAGE" }, orderBy: { position: "asc" }, take: 1 } },
    }),
    db.product.groupBy({ by: ["status"], _count: true }),
    db.product.count({ where: { featured: true } }),
  ]);
  const limitReached = featuredCount >= MAX_FEATURED;
  const countFor = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const total = counts.reduce((s, c) => s + c._count, 0);

  const tabs = [
    { value: "", label: `Todos (${total})` },
    { value: "PUBLISHED", label: `Publicados (${countFor("PUBLISHED")})` },
    { value: "DRAFT", label: `Rascunhos (${countFor("DRAFT")})` },
    { value: "ARCHIVED", label: `Arquivados (${countFor("ARCHIVED")})` },
  ];

  return (
    <>
      <PageHeader
        title="Produtos"
        subtitle="Publique, edite e organize os bichinhos da loja."
        action={
          <Link href="/admin/produtos/novo" className="btn btn-primary">
            + Novo produto
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="scroll-row -mx-4 gap-2 px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {tabs.map((t) => (
            <Link
              key={t.value}
              href={`/admin/produtos?${new URLSearchParams({ ...(t.value ? { status: t.value } : {}), ...(q ? { q } : {}) })}`}
              className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold whitespace-nowrap ${
                status === t.value ? "border-plum bg-lilac-300" : "border-plum/10 bg-white hover:border-plum"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <form className="flex w-full gap-2 sm:w-auto">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Buscar produto…" className="input py-2" />
          <button className="btn btn-light btn-sm">Buscar</button>
        </form>
      </div>

      <Panel>
        {products.length === 0 ? (
          <Empty>
            Nenhum produto por aqui.{" "}
            <Link href="/admin/produtos/novo" className="font-bold underline">
              Cadastrar o primeiro
            </Link>
          </Empty>
        ) : (
          <>
            {/* Celular: lista em cartões */}
            <ul className="-my-1 divide-y divide-plum/10 md:hidden">
              {products.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/produtos/${p.id}`} className="flex items-center gap-3 py-3 active:bg-paper">
                    <ProductImage src={p.images[0]?.url} alt={p.name} seed={p.slug} className="size-14 shrink-0 rounded-xl" sizes="56px" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 font-bold">
                        <span className="truncate">{p.name}</span>
                        {p.featured && (
                          <span role="img" aria-label="Destaque">
                            <StarIcon on className="size-4 shrink-0" />
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-plum-soft">
                        <span className="font-black text-plum">{formatBRL(p.priceCents)}</span>
                        <span>·</span>
                        {p.madeToOrder ? <span>Sob encomenda</span> : <span className={p.stock <= 2 ? "font-bold text-rose-700" : ""}>{p.stock} un.</span>}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <StatusChip map={PRODUCT_STATUS} value={p.status} />
                      {!hasMeasures(p) && p.status !== "ARCHIVED" && (
                        <span className="chip ml-1 bg-butter-100 text-butter-700" title="Sem peso/medidas da embalagem: o frete usa a caixa padrão">sem medidas</span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="-mx-2 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="text-xs tracking-wider text-plum-soft uppercase">
                  <th className="px-2 pb-3 font-extrabold">Produto</th>
                  <th className="px-2 pb-3 font-extrabold">Preço</th>
                  <th className="px-2 pb-3 font-extrabold">Estoque</th>
                  <th className="px-2 pb-3 font-extrabold">Status</th>
                  <th className="px-2 pb-3 text-center font-extrabold" title={`Até ${MAX_FEATURED} produtos aparecem em destaque na página inicial`}>
                    Destaque{" "}
                    <span className={`ml-0.5 rounded-full px-1.5 py-0.5 tabular-nums ${limitReached ? "bg-butter-200 text-plum" : "text-plum-soft"}`}>
                      {featuredCount}/{MAX_FEATURED}
                    </span>
                  </th>
                  <th className="px-2 pb-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/10">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-paper/50">
                    <td className="px-2 py-3">
                      <Link href={`/admin/produtos/${p.id}`} className="flex items-center gap-3">
                        <ProductImage src={p.images[0]?.url} alt={p.name} seed={p.slug} className="size-12 shrink-0 rounded-xl" />
                        <span>
                          <span className="block font-bold">{p.name}</span>
                          <span className="text-xs text-plum-soft">{p.category?.name ?? "Sem categoria"}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-2 py-3 font-bold tabular-nums">{formatBRL(p.priceCents)}</td>
                    <td className="px-2 py-3">
                      {p.madeToOrder ? (
                        <span className="text-plum-soft">Sob encomenda</span>
                      ) : (
                        <span className={p.stock <= 2 ? "font-bold text-rose-700" : ""}>{p.stock} un.</span>
                      )}
                    </td>
                    <td className="px-2 py-3">
                      <StatusChip map={PRODUCT_STATUS} value={p.status} />
                      {!hasMeasures(p) && p.status !== "ARCHIVED" && (
                        <span className="chip ml-1 bg-butter-100 text-butter-700" title="Sem peso/medidas da embalagem: o frete usa a caixa padrão">sem medidas</span>
                      )}
                    </td>
                    <td className="px-2 py-3 text-center">
                      <div className="flex justify-center">
                        <FeaturedToggle id={p.id} featured={p.featured} limitReached={limitReached} />
                      </div>
                    </td>
                    <td className="px-2 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {p.status === "PUBLISHED" && (
                          <Link href={`/produto/${p.slug}`} target="_blank" className="btn btn-light btn-sm">
                            Ver
                          </Link>
                        )}
                        <Link href={`/admin/produtos/${p.id}`} className="btn btn-primary btn-sm">
                          Editar
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Panel>
    </>
  );
}
