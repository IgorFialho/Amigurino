import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { deleteProduct } from "@/actions/admin";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { boxFor, getSettings } from "@/lib/settings";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { getPricingConfig, getSupplies } from "@/lib/pricing-server";
import { brl, computeSheet, percent, type ItemKind } from "@/lib/pricing";

export const metadata = { title: "Editar produto" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ salvo?: string }>;
}) {
  const { id } = await params;
  const { salvo } = await searchParams;
  const [product, categories, soldCount] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } }),
    db.category.findMany({ orderBy: { position: "asc" } }),
    db.orderItem.aggregate({ where: { productId: id, order: { status: { not: "CANCELED" } } }, _sum: { quantity: true } }),
  ]);
  if (!product) notFound();
  const settings = await getSettings();
  const boxes = { P: boxFor("P", settings), M: boxFor("M", settings), G: boxFor("G", settings) };

  // Ficha de custo vinculada (se houver): custo, preço sugerido e lucro com o preço atual da loja
  const sheet = await db.costSheet.findUnique({ where: { productId: id }, include: { items: true } });
  let costInfo: { cost: number; suggested: number | null; profit: number; margin: number } | null = null;
  if (sheet) {
    const [supplies, config] = await Promise.all([getSupplies(), getPricingConfig()]);
    const r = computeSheet(
      {
        items: sheet.items.map((i) => ({ ...i, kind: i.kind as ItemKind })),
        laborMode: sheet.laborMode === "FIXED" ? "FIXED" : "TIME",
        laborMinutes: sheet.laborMinutes,
        laborFixedCents: sheet.laborFixedCents,
        priceCents: product.priceCents,
      },
      supplies,
      config,
    );
    costInfo = { cost: r.cost, suggested: r.suggested, profit: r.card.profit, margin: r.card.margin };
  }

  return (
    <>
      <PageHeader
        title={product.name}
        subtitle={`${soldCount._sum.quantity ?? 0} unidade(s) vendida(s)`}
        back={{ href: "/admin/produtos", label: "Produtos" }}
      />
      {salvo && (
        <p className="mb-6 rounded-2xl border-2 border-mint-300 bg-mint-50 px-4 py-3 text-sm font-bold text-mint-800">
          Produto criado! Você pode continuar editando abaixo.
        </p>
      )}
      <ProductForm categories={categories} product={product} boxes={boxes} />

      <Panel title="Custo e lucro" className="mt-8">
        {sheet && costInfo ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-plum-soft">Custo da peça</dt>
                <dd className="text-lg font-black tabular-nums">{brl(costInfo.cost)}</dd>
              </div>
              <div>
                <dt className="text-plum-soft">Preço sugerido</dt>
                <dd className="text-lg font-black tabular-nums">{costInfo.suggested != null ? brl(costInfo.suggested) : "—"}</dd>
              </div>
              <div>
                <dt className="text-plum-soft">Preço na loja</dt>
                <dd className="text-lg font-black tabular-nums">{brl(product.priceCents / 100)}</dd>
              </div>
              <div>
                <dt className="text-plum-soft">Lucro (cartão)</dt>
                <dd className={`text-lg font-black tabular-nums ${costInfo.profit < 0 ? "text-rose-700" : "text-mint-800"}`}>
                  {brl(costInfo.profit)} <span className="text-sm">({percent(costInfo.margin)})</span>
                </dd>
              </div>
            </dl>
            <Link href={`/admin/custos/${sheet.id}`} className="btn btn-light btn-sm">
              Abrir ficha de custo
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-xl text-sm text-plum-soft">Calcule quanto custa fazer esta peça e quanto cobrar para ter lucro.</p>
            <Link href={`/admin/custos/novo?produto=${product.id}`} className="btn btn-primary btn-sm">
              Criar ficha de custo
            </Link>
          </div>
        )}
      </Panel>

      <Panel title="Zona de perigo" className="mt-8 border-rose-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-plum-soft">
            Excluir remove o produto e as fotos para sempre. Pedidos antigos continuam com o nome e o preço registrados.
            Se quiser só tirar da loja, mude o status para <strong>Arquivado</strong>.
          </p>
          <form action={deleteProduct}>
            <input type="hidden" name="id" value={product.id} />
            <SubmitButton className="btn btn-danger btn-sm" pendingText="Excluindo…" confirm={`Excluir "${product.name}" para sempre?`}>
              Excluir produto
            </SubmitButton>
          </form>
        </div>
      </Panel>
    </>
  );
}
