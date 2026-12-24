import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { PRODUCT_STATUS, formatBRL } from "@/lib/format";
import { quickUpdateProduct } from "@/actions/admin";
import { PageHeader, Panel, StatusChip, Empty } from "@/components/admin/ui";
import { ProductImage } from "@/components/product-image";

export const metadata = { title: "Produtos" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "" } = await searchParams;
  const where: Prisma.ProductWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
  };
  const [products, counts] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: { category: true, images: { where: { kind: "IMAGE" }, orderBy: { position: "asc" }, take: 1 } },
    }),
    db.product.groupBy({ by: ["status"], _count: true }),
  ]);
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
                        {p.featured && <span aria-label="Destaque">⭐</span>}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-plum-soft">
                        <span className="font-black text-plum">{formatBRL(p.priceCents)}</span>
                        <span>·</span>
                        {p.madeToOrder ? <span>Sob encomenda</span> : <span className={p.stock <= 2 ? "font-bold text-rose-700" : ""}>{p.stock} un.</span>}
                      </span>
                    </span>
                    <StatusChip map={PRODUCT_STATUS} value={p.status} />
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
                  <th className="px-2 pb-3 text-center font-extrabold">Destaque</th>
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
                    </td>
                    <td className="px-2 py-3 text-center">
                      <form action={quickUpdateProduct}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="field" value="featured" />
                        <button
                          className={`text-xl transition-transform hover:scale-125 ${p.featured ? "" : "opacity-25 grayscale"}`}
                          aria-label={p.featured ? "Remover dos destaques" : "Destacar na página inicial"}
                          title={p.featured ? "Remover dos destaques" : "Destacar na página inicial"}
                        >
                          ⭐
                        </button>
                      </form>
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
