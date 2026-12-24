import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader, Empty } from "@/components/admin/ui";
import { getPricingConfig, getSupplies } from "@/lib/pricing-server";
import { brl, computeSheet, percent, type ItemKind } from "@/lib/pricing";

export const metadata = { title: "Custos e preços" };

export default async function CostSheetsPage() {
  const [sheets, supplies, config] = await Promise.all([
    db.costSheet.findMany({
      orderBy: { updatedAt: "desc" },
      include: { items: { orderBy: { position: "asc" } }, product: { select: { name: true, priceCents: true } } },
    }),
    getSupplies(),
    getPricingConfig(),
  ]);

  const rows = sheets.map((s) => {
    const r = computeSheet(
      {
        items: s.items.map((i) => ({ ...i, kind: i.kind as ItemKind })),
        laborMode: s.laborMode === "FIXED" ? "FIXED" : "TIME",
        laborMinutes: s.laborMinutes,
        laborFixedCents: s.laborFixedCents,
        priceCents: s.priceCents,
      },
      supplies,
      config,
    );
    return { s, r };
  });

  return (
    <>
      <PageHeader
        title="Fichas das peças"
        subtitle="Quanto cada peça custa, quanto cobrar e quanto sobra de lucro."
        action={
          <Link href="/admin/custos/novo" className="btn btn-primary">
            ＋ Nova ficha
          </Link>
        }
      />
      {supplies.length === 0 && (
        <p className="mb-6 rounded-2xl border-2 border-butter-300 bg-butter-50 px-4 py-3 text-sm font-bold">
          Comece cadastrando seus insumos (olhinhos, linhas e enchimento) em{" "}
          <Link href="/admin/custos/insumos" className="underline">
            Insumos e taxas
          </Link>
          .
        </p>
      )}
      {rows.length === 0 ? (
        <Empty>Nenhuma ficha ainda. Crie a ficha de uma peça para ver o custo e o preço sugerido.</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map(({ s, r }) => {
            const negative = r.card.profit < 0;
            return (
              <li key={s.id}>
                <Link
                  href={`/admin/custos/${s.id}`}
                  className="block h-full rounded-3xl border-2 border-plum/10 bg-white p-5 transition-colors hover:border-plum"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-xl font-semibold">{s.name}</h2>
                      <p className="text-sm text-plum-soft">
                        {s.product ? `Produto: ${s.product.name}` : "Só simulação"} · mão de obra{" "}
                        {s.laborMode === "FIXED" ? "valor fechado" : `${s.laborMinutes} min`}
                      </p>
                    </div>
                    <span className={`chip shrink-0 ${negative ? "bg-rose-100 text-rose-800" : "bg-mint-200"}`}>
                      lucro {percent(r.card.margin)}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <dt className="text-plum-soft">Custo</dt>
                      <dd className="font-black tabular-nums">{brl(r.cost)}</dd>
                    </div>
                    <div>
                      <dt className="text-plum-soft">{r.usingSuggested ? "Preço sugerido" : "Preço"}</dt>
                      <dd className="font-black tabular-nums">{brl(r.price)}</dd>
                    </div>
                    <div>
                      <dt className="text-plum-soft">Lucro</dt>
                      <dd className={`font-black tabular-nums ${negative ? "text-rose-700" : "text-mint-800"}`}>{brl(r.card.profit)}</dd>
                    </div>
                  </dl>
                  {s.product && Math.round(r.price * 100) !== s.product.priceCents && (
                    <p className="mt-3 text-xs font-bold text-plum-soft">Na loja está por {brl(s.product.priceCents / 100)}</p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
