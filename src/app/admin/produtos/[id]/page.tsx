import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { deleteProduct } from "@/actions/admin";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { SubmitButton } from "@/components/submit-button";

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
      <ProductForm categories={categories} product={product} />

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
