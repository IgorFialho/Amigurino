import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { CostSheetForm } from "@/components/admin/cost-sheet-form";
import { getPricingConfig, getSupplies } from "@/lib/pricing-server";

export const metadata = { title: "Nova ficha de custo" };

export default async function NewCostSheetPage({ searchParams }: { searchParams: Promise<{ produto?: string }> }) {
  const { produto } = await searchParams;
  const [supplies, config, products] = await Promise.all([
    getSupplies(),
    getPricingConfig(),
    db.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, priceCents: true, costSheet: { select: { id: true } } } }),
  ]);
  const fromProduct = products.find((p) => p.id === produto && !p.costSheet);

  return (
    <>
      <PageHeader title="Nova ficha" subtitle="Preencha os materiais e o tempo — o resultado aparece na hora." back={{ href: "/admin/custos", label: "Fichas das peças" }} />
      <CostSheetForm
        supplies={supplies}
        config={config}
        products={products.map((p) => ({ id: p.id, name: p.name, priceCents: p.priceCents, taken: !!p.costSheet }))}
        defaultProductId={fromProduct?.id}
        defaultName={fromProduct?.name}
      />
    </>
  );
}
