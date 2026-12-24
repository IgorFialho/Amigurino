import { db } from "@/lib/db";
import { PageHeader, Panel } from "@/components/admin/ui";
import { PricingConfigForm, SupplySection } from "@/components/admin/pricing-base";
import { getPricingConfig } from "@/lib/pricing-server";
import { SUPPLY_KINDS, type SupplyKind } from "@/lib/pricing";

export const metadata = { title: "Insumos e taxas" };

export default async function SuppliesPage({ searchParams }: { searchParams: Promise<{ emuso?: string }> }) {
  const { emuso } = await searchParams;
  const [config, supplies] = await Promise.all([
    getPricingConfig(),
    db.supply.findMany({ orderBy: [{ name: "asc" }], include: { _count: { select: { items: true } } } }),
  ]);
  const rows = (kind: SupplyKind) =>
    supplies
      .filter((s) => s.kind === kind)
      .map((s) => ({ id: s.id, kind: s.kind, name: s.name, packQuantity: s.packQuantity, packPriceCents: s.packPriceCents, inUse: s._count.items }));

  return (
    <>
      <PageHeader title="Insumos e taxas" subtitle="Cadastre o que você compra em pacote — o valor por par ou por grama é calculado sozinho." />
      {emuso && (
        <p className="mb-6 rounded-2xl border-2 border-butter-300 bg-butter-50 px-4 py-3 text-sm font-bold">
          Esse insumo está sendo usado em {emuso} ficha(s) e não pode ser excluído. Você pode editar o valor dele.
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Valores padrão" className="xl:col-span-2">
          <PricingConfigForm config={config} />
        </Panel>
        {(["EYE", "YARN", "STUFFING"] as SupplyKind[]).map((kind) => (
          <Panel key={kind} title={SUPPLY_KINDS[kind].plural} className={kind === "STUFFING" ? "xl:col-span-2" : ""}>
            <SupplySection kind={kind} supplies={rows(kind)} />
          </Panel>
        ))}
      </div>
    </>
  );
}
