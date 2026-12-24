"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { saveCostSheet } from "@/actions/pricing";
import { centsToInput, parseBRLToCents } from "@/lib/format";
import {
  SUPPLY_KINDS,
  brl,
  brlUnit,
  computeSheet,
  parseDecimal,
  percent,
  unitCost,
  type PricingConfig,
  type SheetItemInput,
  type SupplyKind,
  type SupplyLite,
} from "@/lib/pricing";
import { Select } from "../ui/select";

type Row = { key: string; supplyId: string; quantity: string };
type ExtraRow = { key: string; description: string; value: string };

export type SheetData = {
  id: string;
  name: string;
  productId: string | null;
  laborMode: string;
  laborMinutes: number;
  laborFixedCents: number;
  priceCents: number | null;
  items: { kind: string; supplyId: string | null; quantity: number; description: string | null; extraCents: number }[];
};

let seq = 0;
const newKey = () => `r${++seq}`;
const qtyText = (n: number) => (n ? n.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : "");

export function CostSheetForm({
  supplies,
  config,
  products,
  sheet,
  defaultProductId,
  defaultName,
}: {
  supplies: SupplyLite[];
  config: PricingConfig;
  products: { id: string; name: string; priceCents: number; taken: boolean }[];
  sheet?: SheetData;
  defaultProductId?: string;
  defaultName?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ error?: string; success?: string } | null>(null);

  const ofKind = (k: SupplyKind) => supplies.filter((s) => s.kind === k);
  const initRows = (k: SupplyKind): Row[] => {
    const existing = sheet?.items.filter((i) => i.kind === k) ?? [];
    if (existing.length) return existing.map((i) => ({ key: newKey(), supplyId: i.supplyId ?? "", quantity: qtyText(i.quantity) }));
    if (sheet) return [];
    const first = k === "EYE" ? (ofKind(k).find((s) => s.name === "10 mm") ?? ofKind(k)[0]) : ofKind(k)[0];
    return [{ key: newKey(), supplyId: first?.id ?? "", quantity: "" }];
  };

  const [name, setName] = useState(sheet?.name ?? defaultName ?? "");
  const [productId, setProductId] = useState(sheet?.productId ?? defaultProductId ?? "");
  const [eyes, setEyes] = useState<Row[]>(() => initRows("EYE"));
  const [stuffing, setStuffing] = useState<Row[]>(() => initRows("STUFFING"));
  const [yarns, setYarns] = useState<Row[]>(() => initRows("YARN"));
  const [extras, setExtras] = useState<ExtraRow[]>(
    () =>
      sheet?.items
        .filter((i) => i.kind === "EXTRA")
        .map((i) => ({ key: newKey(), description: i.description ?? "", value: centsToInput(i.extraCents) })) ?? [],
  );
  const [laborMode, setLaborMode] = useState<"TIME" | "FIXED">(sheet?.laborMode === "FIXED" ? "FIXED" : "TIME");
  const [minutes, setMinutes] = useState(sheet?.laborMinutes ? String(sheet.laborMinutes) : "");
  const [fixed, setFixed] = useState(sheet?.laborFixedCents ? centsToInput(sheet.laborFixedCents) : "");
  const [price, setPrice] = useState<string | null>(sheet?.priceCents != null ? centsToInput(sheet.priceCents) : null);
  const [applyPrice, setApplyPrice] = useState(false);

  const items: SheetItemInput[] = useMemo(
    () => [
      ...eyes.map((r) => ({ kind: "EYE" as const, supplyId: r.supplyId || null, quantity: parseDecimal(r.quantity) })),
      ...stuffing.map((r) => ({ kind: "STUFFING" as const, supplyId: r.supplyId || null, quantity: parseDecimal(r.quantity) })),
      ...yarns.map((r) => ({ kind: "YARN" as const, supplyId: r.supplyId || null, quantity: parseDecimal(r.quantity) })),
      ...extras.map((r) => ({ kind: "EXTRA" as const, description: r.description, extraCents: parseBRLToCents(r.value) ?? 0 })),
    ],
    [eyes, stuffing, yarns, extras],
  );
  const laborMinutes = Math.round(parseDecimal(minutes));
  const laborFixedCents = parseBRLToCents(fixed) ?? 0;
  const priceCents = price == null ? null : (parseBRLToCents(price) ?? 0);
  const result = computeSheet({ items, laborMode, laborMinutes, laborFixedCents, priceCents }, supplies, config);
  const linked = products.find((p) => p.id === productId);

  function save() {
    setMessage(null);
    startTransition(async () => {
      const res = await saveCostSheet({
        id: sheet?.id,
        name,
        productId: productId || null,
        laborMode,
        laborMinutes,
        laborFixedCents,
        priceCents,
        items,
        applyPrice: applyPrice && !!productId,
      });
      setMessage(res);
      if (res?.success) {
        setApplyPrice(false);
        if (!sheet && res.id) router.replace(`/admin/custos/${res.id}?salvo=1`);
        else router.refresh();
      }
    });
  }

  const productOptions = [
    { value: "", label: "Nenhum (só simulação)" },
    ...products.filter((p) => !p.taken || p.id === productId).map((p) => ({ value: p.id, label: p.name, hint: `Preço atual: ${brl(p.priceCents / 100)}` })),
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
      {/* ---------- ENTRADAS ---------- */}
      <div className="space-y-6">
        <section className="rounded-3xl border-2 border-plum/10 bg-white p-4 sm:p-6">
          <h2 className="mb-4 font-display text-xl font-semibold">Peça</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field">
              <span className="label">Nome da peça</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Gato Bola" required maxLength={80} />
            </label>
            <div className="field">
              <span className="label">Produto da loja (opcional)</span>
              <Select ariaLabel="Produto vinculado" value={productId} onChange={setProductId} options={productOptions} />
            </div>
          </div>
        </section>

        <SupplyRows kind="EYE" title="Olhinhos" unitLabel="pares" rows={eyes} setRows={setEyes} supplies={ofKind("EYE")} placeholder="1" />
        <SupplyRows kind="STUFFING" title="Enchimento" unitLabel="g" rows={stuffing} setRows={setStuffing} supplies={ofKind("STUFFING")} placeholder="7" />
        <SupplyRows kind="YARN" title="Linhas" unitLabel="g" rows={yarns} setRows={setYarns} supplies={ofKind("YARN")} placeholder="19" addLabel="Adicionar outra cor/fio" />

        <section className="rounded-3xl border-2 border-plum/10 bg-white p-4 sm:p-6">
          <h2 className="mb-1 font-display text-xl font-semibold">Extras</h2>
          <p className="hint mb-4">Argola de chaveiro, laço, embalagem, etiqueta…</p>
          <div className="space-y-2">
            {extras.map((r) => (
              <div key={r.key} className="grid grid-cols-[1fr_7.5rem_auto] items-center gap-2">
                <input
                  className="input py-2.5"
                  value={r.description}
                  onChange={(e) => setExtras((a) => a.map((x) => (x.key === r.key ? { ...x, description: e.target.value } : x)))}
                  placeholder="Descrição (ex.: Argola de chaveiro)"
                  aria-label="Descrição do extra"
                  maxLength={120}
                />
                <MoneyInput value={r.value} onChange={(v) => setExtras((a) => a.map((x) => (x.key === r.key ? { ...x, value: v } : x)))} ariaLabel="Valor do extra" />
                <RemoveBtn onClick={() => setExtras((a) => a.filter((x) => x.key !== r.key))} />
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-light btn-sm mt-3" onClick={() => setExtras((a) => [...a, { key: newKey(), description: "", value: "" }])}>
            ＋ Adicionar extra
          </button>
        </section>

        <section className="rounded-3xl border-2 border-plum/10 bg-white p-4 sm:p-6">
          <h2 className="mb-4 font-display text-xl font-semibold">Mão de obra</h2>
          <div className="mb-4 inline-flex rounded-full border-2 border-plum bg-paper p-1" role="radiogroup" aria-label="Forma de cobrar a mão de obra">
            {(
              [
                ["TIME", "Por tempo"],
                ["FIXED", "Valor fechado"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={laborMode === v}
                onClick={() => setLaborMode(v)}
                className={`rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${laborMode === v ? "bg-plum text-cream" : "text-plum"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {laborMode === "TIME" ? (
            <label className="field max-w-xs">
              <span className="label">Tempo de trabalho (minutos)</span>
              <div className="flex items-center rounded-2xl border-2 border-plum/15 bg-white pr-4 focus-within:border-lilac-500 focus-within:ring-4 focus-within:ring-lilac-200">
                <input className="w-full bg-transparent px-4 py-3 outline-none" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="30" />
                <span className="text-sm text-plum-soft">min</span>
              </div>
              <span className="hint">
                Sua hora: {brl(config.hourlyCents / 100)} ({brlUnit(config.hourlyCents / 100 / 60)}/min). Ideal para peças menores.
              </span>
            </label>
          ) : (
            <label className="field max-w-xs">
              <span className="label">Quanto você quer ganhar (R$)</span>
              <MoneyInput value={fixed} onChange={setFixed} ariaLabel="Valor fechado da mão de obra" />
              <span className="hint">Ideal para peças maiores.</span>
            </label>
          )}
        </section>
      </div>

      {/* ---------- RESULTADO ---------- */}
      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <section className="rounded-3xl border-2 border-plum bg-white p-5 shadow-pop">
          <h2 className="mb-3 font-display text-xl font-semibold">Custo da peça</h2>
          <div className="space-y-2 text-[0.95rem]">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                <span className="flex items-center gap-1.5">
                  Materiais
                  <svg viewBox="0 0 24 24" className="size-3.5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
                <span className="font-bold tabular-nums">{brl(result.materials)}</span>
              </summary>
              <ul className="mt-2 space-y-1 rounded-2xl bg-paper p-3 text-sm">
                {result.lines.filter((l) => l.cost > 0 || l.missing).length === 0 && <li className="text-plum-soft">Preencha os materiais ao lado.</li>}
                {result.lines
                  .filter((l) => l.cost > 0 || l.missing)
                  .map((l, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span>
                        {l.label} <span className="text-plum-soft">· {l.detail}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">{brl(l.cost)}</span>
                    </li>
                  ))}
              </ul>
            </details>
            <Line label="Mão de obra" value={brl(result.labor)} />
            <div className="border-t-2 border-dashed border-plum/15 pt-2">
              <Line label={<strong>Custo total</strong>} value={<strong className="text-lg">{brl(result.cost)}</strong>} />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border-2 border-plum bg-butter-100 p-5">
          <p className="text-sm font-bold text-plum-soft">Com {percent(config.targetMarginPct / 100)} de lucro alvo, você deve cobrar</p>
          <p className="font-display text-4xl font-semibold tabular-nums">{result.suggested != null ? brl(result.suggested) : "—"}</p>
          <p className="hint mt-1">
            Já cobre material, mão de obra e a taxa de {percent(config.cardFeePct / 100)} da maquininha.{" "}
            <Link href="/admin/custos/insumos" className="font-bold underline decoration-dotted underline-offset-2">
              Mudar lucro alvo
            </Link>
          </p>
        </section>

        <section className="rounded-3xl border-2 border-plum/10 bg-white p-5">
          <label className="field">
            <span className="label">Preço de venda (simulação)</span>
            <MoneyInput
              value={price ?? (result.suggested != null ? centsToInput(Math.round(result.suggested * 100)) : "")}
              onChange={(v) => setPrice(v)}
              ariaLabel="Preço de venda"
              big
            />
          </label>
          {price != null && (
            <button type="button" className="mt-2 text-sm font-bold underline decoration-dotted underline-offset-4" onClick={() => setPrice(null)}>
              Usar o preço sugerido
            </button>
          )}

          <div className="mt-4 grid gap-3">
            <Scenario
              title="Cartão / maquininha"
              rows={[
                ["Preço de venda", brl(result.card.price)],
                [`Taxa (${percent(config.cardFeePct / 100)})`, "− " + brl(result.card.fee)],
                ["Material + mão de obra", "− " + brl(result.cost)],
              ]}
              profit={result.card.profit}
              margin={result.card.margin}
            />
            <Scenario
              title={config.pixDiscountPct > 0 ? `Pix (${percent(config.pixDiscountPct / 100)} de desconto, sem taxa)` : "Pix (sem taxa)"}
              rows={[
                ...(config.pixDiscountPct > 0
                  ? ([
                      ["Preço de venda", brl(result.card.price)],
                      ["Desconto Pix", "− " + brl(result.pix.discount)],
                    ] as [string, string][])
                  : ([["Preço de venda", brl(result.pix.price)]] as [string, string][])),
                ["Material + mão de obra", "− " + brl(result.cost)],
              ]}
              profit={result.pix.profit}
              margin={result.pix.margin}
            />
          </div>
        </section>

        <section className="space-y-3 rounded-3xl border-2 border-plum/10 bg-white p-5">
          {linked && (
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1 size-5 accent-[var(--color-plum)]" checked={applyPrice} onChange={(e) => setApplyPrice(e.target.checked)} />
              <span>
                <span className="block font-bold">Usar {brl(result.price)} como preço na loja</span>
                <span className="hint">
                  Hoje &quot;{linked.name}&quot; está por {brl(linked.priceCents / 100)}.
                </span>
              </span>
            </label>
          )}
          {message && (
            <p
              role={message.error ? "alert" : "status"}
              className={`rounded-2xl border-2 px-4 py-3 text-sm font-bold ${
                message.error ? "border-rose-300 bg-rose-50 text-rose-800" : "border-mint-300 bg-mint-50 text-mint-800"
              }`}
            >
              {message.error ?? message.success}
            </p>
          )}
          <button type="button" className="btn btn-dark w-full" onClick={save} disabled={pending}>
            {pending ? "Salvando…" : sheet ? "Salvar ficha" : "Criar ficha"}
          </button>
        </section>
      </aside>

      {/* resumo fixo no celular */}
      <div className="sticky bottom-3 z-30 flex items-center justify-between gap-3 rounded-2xl border-2 border-plum bg-plum px-4 py-3 text-cream shadow-pop xl:hidden">
        <span className="text-sm">
          Custo <strong className="tabular-nums">{brl(result.cost)}</strong>
        </span>
        <span className="text-sm">
          Cobrar <strong className="tabular-nums">{result.suggested != null ? brl(result.suggested) : "—"}</strong>
        </span>
        <span className={`text-sm ${result.card.profit < 0 ? "text-pink-300" : ""}`}>
          Lucro <strong className="tabular-nums">{percent(result.card.margin)}</strong>
        </span>
      </div>
    </div>
  );
}

function SupplyRows({
  kind,
  title,
  unitLabel,
  rows,
  setRows,
  supplies,
  placeholder,
  addLabel,
}: {
  kind: SupplyKind;
  title: string;
  unitLabel: string;
  rows: Row[];
  setRows: React.Dispatch<React.SetStateAction<Row[]>>;
  supplies: SupplyLite[];
  placeholder: string;
  addLabel?: string;
}) {
  const k = SUPPLY_KINDS[kind];
  const byId = new Map(supplies.map((s) => [s.id, s]));
  return (
    <section className="rounded-3xl border-2 border-plum/10 bg-white p-4 sm:p-6">
      <h2 className="mb-4 font-display text-xl font-semibold">{title}</h2>
      {supplies.length === 0 ? (
        <p className="text-sm text-plum-soft">
          Nenhum {k.label.toLowerCase()} cadastrado.{" "}
          <Link href="/admin/custos/insumos" className="font-bold text-plum underline decoration-dotted underline-offset-2">
            Cadastrar em Insumos e taxas
          </Link>
        </p>
      ) : (
        <>
          <div className="space-y-2">
            {rows.map((r) => {
              const s = byId.get(r.supplyId);
              const cost = s ? parseDecimal(r.quantity) * unitCost(s) : 0;
              return (
                <div key={r.key} className="grid grid-cols-[1fr_6.5rem_auto] items-center gap-2 sm:grid-cols-[1fr_7rem_5.5rem_auto]">
                  <Select
                    ariaLabel={`${k.label}: tipo`}
                    value={r.supplyId}
                    onChange={(v) => setRows((a) => a.map((x) => (x.key === r.key ? { ...x, supplyId: v } : x)))}
                    buttonClassName="py-2.5"
                    options={[
                      ...(r.supplyId ? [] : [{ value: "", label: "Escolha…" }]),
                      ...supplies.map((o) => ({ value: o.id, label: o.name, hint: `${brlUnit(unitCost(o))}/${k.unit}` })),
                    ]}
                  />
                  <div className="flex items-center rounded-2xl border-2 border-plum/15 bg-white pr-3 focus-within:border-lilac-500 focus-within:ring-4 focus-within:ring-lilac-200">
                    <input
                      className="w-full min-w-0 bg-transparent py-2.5 pl-3 text-right tabular-nums outline-none"
                      inputMode="decimal"
                      value={r.quantity}
                      placeholder={placeholder}
                      aria-label={`${k.label}: quantidade em ${unitLabel}`}
                      onChange={(e) => setRows((a) => a.map((x) => (x.key === r.key ? { ...x, quantity: e.target.value } : x)))}
                    />
                    <span className="pl-1.5 text-sm text-plum-soft">{unitLabel}</span>
                  </div>
                  <span className="hidden text-right text-sm font-bold tabular-nums sm:block">{brl(cost)}</span>
                  <RemoveBtn onClick={() => setRows((a) => a.filter((x) => x.key !== r.key))} />
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-light btn-sm mt-3"
            onClick={() => setRows((a) => [...a, { key: newKey(), supplyId: supplies[0]?.id ?? "", quantity: "" }])}
          >
            ＋ {addLabel ?? `Adicionar ${k.label.toLowerCase()}`}
          </button>
        </>
      )}
    </section>
  );
}

function MoneyInput({ value, onChange, ariaLabel, big }: { value: string; onChange: (v: string) => void; ariaLabel: string; big?: boolean }) {
  return (
    <div className="flex items-center rounded-2xl border-2 border-plum/15 bg-white pl-3 focus-within:border-lilac-500 focus-within:ring-4 focus-within:ring-lilac-200">
      <span className="text-sm text-plum-soft">R$</span>
      <input
        className={`w-full min-w-0 bg-transparent py-2.5 pr-3 pl-1.5 text-right tabular-nums outline-none ${big ? "py-3 text-xl font-black" : ""}`}
        inputMode="decimal"
        value={value}
        placeholder="0,00"
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function RemoveBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Remover linha" className="grid size-9 place-items-center rounded-full text-plum-soft transition-colors hover:bg-rose-100 hover:text-rose-700">
      ✕
    </button>
  );
}

function Line({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span className="font-bold tabular-nums">{value}</span>
    </div>
  );
}

function Scenario({ title, rows, profit, margin }: { title: string; rows: [string, string][]; profit: number; margin: number }) {
  const negative = profit < 0;
  return (
    <div className={`rounded-2xl border-2 p-4 ${negative ? "border-rose-300 bg-rose-50" : "border-mint-300 bg-mint-50"}`}>
      <p className="mb-2 text-sm font-extrabold">{title}</p>
      <dl className="space-y-1 text-sm">
        {rows.map(([l, v]) => (
          <div key={l} className="flex justify-between gap-3">
            <dt className="text-plum-soft">{l}</dt>
            <dd className="tabular-nums">{v}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 border-t border-plum/10 pt-1.5">
          <dt className="font-bold">Lucro da empresa</dt>
          <dd className={`text-lg font-black tabular-nums ${negative ? "text-rose-700" : "text-mint-800"}`}>
            {brl(profit)} <span className="text-sm">({percent(margin)})</span>
          </dd>
        </div>
      </dl>
      {negative && <p className="mt-2 text-xs font-bold text-rose-700">Esse preço dá prejuízo — suba o preço ou reveja os custos.</p>}
    </div>
  );
}
