import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader, Panel } from "@/components/admin/ui";
import { CostSheetForm } from "@/components/admin/cost-sheet-form";
import { SubmitButton } from "@/components/submit-button";
import { deleteCostSheet } from "@/actions/pricing";
import { getPricingConfig, getSupplies } from "@/lib/pricing-server";

export const metadata = { title: "Ficha de custo" };

export default async function CostSheetPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string }> }) {
  const { id } = await params;
  const { salvo } = await searchParams;
  const [sheet, supplies, config, products] = await Promise.all([
    db.costSheet.findUnique({ where: { id }, include: { items: { orderBy: { position: "asc" } } } }),
    getSupplies(),
    getPricingConfig(),
    db.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, priceCents: true, costSheet: { select: { id: true } } } }),
  ]);
  if (!sheet) notFound();

  return (
    <>
      <PageHeader title={sheet.name} subtitle="Ficha de custo" back={{ href: "/admin/custos", label: "Fichas das peças" }} />
      {salvo && (
        <p className="mb-6 rounded-2xl border-2 border-mint-300 bg-mint-50 px-4 py-3 text-sm font-bold text-mint-800">Ficha criada!</p>
      )}
      <CostSheetForm
        supplies={supplies}
        config={config}
        products={products.map((p) => ({ id: p.id, name: p.name, priceCents: p.priceCents, taken: !!p.costSheet && p.costSheet.id !== sheet.id }))}
        sheet={{
          id: sheet.id,
          name: sheet.name,
          productId: sheet.productId,
          laborMode: sheet.laborMode,
          laborMinutes: sheet.laborMinutes,
          laborFixedCents: sheet.laborFixedCents,
          priceCents: sheet.priceCents,
          items: sheet.items.map((i) => ({ kind: i.kind, supplyId: i.supplyId, quantity: i.quantity, description: i.description, extraCents: i.extraCents })),
        }}
      />
      <Panel title="Excluir ficha" className="mt-8 border-rose-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-plum-soft">Apaga só esta ficha de custo. O produto da loja e os insumos continuam como estão.</p>
          <form action={deleteCostSheet}>
            <input type="hidden" name="id" value={sheet.id} />
            <SubmitButton className="btn btn-danger btn-sm" pendingText="Excluindo…" confirm={`Excluir a ficha "${sheet.name}"?`}>
              Excluir ficha
            </SubmitButton>
          </form>
        </div>
      </Panel>
    </>
  );
}
