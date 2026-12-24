"use client";

import { useActionState, useEffect, useState } from "react";
import { deleteSupply, savePricingConfig, saveSupply, type PricingState } from "@/actions/pricing";
import { centsToInput } from "@/lib/format";
import { EYE_SIZES, SUPPLY_KINDS, brl, brlUnit, parseDecimal, unitCost, type PricingConfig, type SupplyKind } from "@/lib/pricing";
import { FormMessage, SubmitButton } from "../submit-button";

/* ===================== VALORES PADRÃO ===================== */

export function PricingConfigForm({ config }: { config: PricingConfig }) {
  const [state, action] = useActionState<PricingState, FormData>(savePricingConfig, null);
  const [hourly, setHourly] = useState(centsToInput(config.hourlyCents));
  const [fee, setFee] = useState(String(config.cardFeePct).replace(".", ","));
  const [margin, setMargin] = useState(String(config.targetMarginPct).replace(".", ","));
  const perMinute = parseDecimal(hourly) / 60;
  const tooHigh = parseDecimal(fee) + parseDecimal(margin) >= 100;

  return (
    <form action={action} className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          <span className="label">Valor da sua hora (R$)</span>
          <input className="input" name="hourly" inputMode="decimal" value={hourly} onChange={(e) => setHourly(e.target.value)} placeholder="20,00" required />
          <span className="hint">
            = <strong>{brlUnit(perMinute)}</strong> por minuto
          </span>
        </label>
        <label className="field">
          <span className="label">Taxa da maquininha (%)</span>
          <input className="input" name="cardFee" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="7" required />
          <span className="hint">Descontada do preço quando a cliente paga no cartão.</span>
        </label>
        <label className="field">
          <span className="label">Desconto no Pix (%) — opcional</span>
          <input className="input" name="pixDiscount" inputMode="decimal" defaultValue={config.pixDiscountPct ? String(config.pixDiscountPct).replace(".", ",") : ""} placeholder="0" />
          <span className="hint">Desconto que você dá para quem paga no Pix (sem taxa).</span>
        </label>
        <label className="field">
          <span className="label">Lucro alvo (%)</span>
          <input className="input" name="targetMargin" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} placeholder="40" required />
          <span className="hint">Quanto do preço de venda sobra de lucro, já sem material, mão de obra e taxa.</span>
        </label>
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="roundUp" defaultChecked={config.roundUp} className="peer sr-only" />
        <span className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-2 border-plum bg-paper transition-colors peer-checked:bg-mint-400 peer-focus-visible:ring-4 peer-focus-visible:ring-lilac-200 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:border-2 after:border-plum after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
        <span>
          <span className="block font-bold">Arredondar o preço sugerido para cima</span>
          <span className="hint">Ex.: R$ 28,41 vira R$ 29,00.</span>
        </span>
      </label>
      {tooHigh && <p className="text-sm font-bold text-rose-700">Taxa + lucro alvo precisam somar menos de 100%.</p>}
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark justify-self-start" pendingText="Salvando…" disabled={tooHigh}>
        Salvar valores padrão
      </SubmitButton>
    </form>
  );
}

/* ===================== INSUMOS ===================== */

type SupplyRow = { id: string; kind: string; name: string; packQuantity: number; packPriceCents: number; inUse: number };

const KIND_COPY: Record<SupplyKind, { add: string; empty: string; example: string }> = {
  EYE: { add: "Adicionar olhinho", empty: "Nenhum olhinho cadastrado.", example: "Ex.: 10 mm — 25 pares por R$ 18,00 = R$ 0,72/par" },
  YARN: { add: "Adicionar linha", empty: "Nenhuma linha cadastrada.", example: "Ex.: Chenille — 100 g por R$ 21,65 = R$ 0,2165/g" },
  STUFFING: { add: "Adicionar enchimento", empty: "Nenhum enchimento cadastrado.", example: "Ex.: 1.000 g por R$ 32,00 = R$ 0,032/g" },
};

const qty = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export function SupplySection({ kind, supplies }: { kind: SupplyKind; supplies: SupplyRow[] }) {
  const [editing, setEditing] = useState<string | null>(null); // id ou "new"
  const k = SUPPLY_KINDS[kind];
  const copy = KIND_COPY[kind];

  return (
    <div>
      {supplies.length === 0 && editing !== "new" && <p className="text-sm text-plum-soft">{copy.empty}</p>}
      <ul className="divide-y divide-plum/10">
        {supplies.map((s) =>
          editing === s.id ? (
            <li key={s.id} className="py-3">
              <SupplyForm kind={kind} supply={s} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{s.name}</p>
                <p className="text-sm text-plum-soft">
                  {qty(s.packQuantity)} {kind === "EYE" ? "pares" : "g"} por {brl(s.packPriceCents / 100)}
                </p>
              </div>
              <span className="rounded-full bg-butter-100 px-3 py-1 text-sm font-black tabular-nums">
                {brlUnit(unitCost(s))}/{k.unit}
              </span>
              <div className="flex items-center gap-3">
                <button type="button" className="text-sm font-bold underline decoration-dotted underline-offset-4" onClick={() => setEditing(s.id)}>
                  Editar
                </button>
                {s.inUse > 0 ? (
                  <span className="text-xs text-plum-soft" title="Usado em fichas de peças — edite em vez de excluir">
                    em {s.inUse} ficha{s.inUse > 1 ? "s" : ""}
                  </span>
                ) : (
                  <form action={deleteSupply}>
                    <input type="hidden" name="id" value={s.id} />
                    <SubmitButton className="text-sm font-bold text-rose-700 underline decoration-dotted underline-offset-4" pendingText="…" confirm={`Excluir "${s.name}"?`}>
                      Excluir
                    </SubmitButton>
                  </form>
                )}
              </div>
            </li>
          ),
        )}
      </ul>
      {editing === "new" ? (
        <div className="mt-3 rounded-2xl border-2 border-dashed border-plum/20 bg-paper/50 p-4">
          <SupplyForm kind={kind} onDone={() => setEditing(null)} />
        </div>
      ) : (
        <button type="button" className="btn btn-light btn-sm mt-3" onClick={() => setEditing("new")}>
          ＋ {copy.add}
        </button>
      )}
    </div>
  );
}

function SupplyForm({ kind, supply, onDone }: { kind: SupplyKind; supply?: SupplyRow; onDone: () => void }) {
  const [state, action] = useActionState<PricingState, FormData>(saveSupply, null);
  const k = SUPPLY_KINDS[kind];
  const [size, setSize] = useState<string>(supply?.name ?? "");
  const [packQuantity, setPackQuantity] = useState(supply ? qty(supply.packQuantity) : "");
  const [packPrice, setPackPrice] = useState(supply ? centsToInput(supply.packPriceCents) : "");
  const unit = unitCost({ packQuantity: parseDecimal(packQuantity), packPriceCents: Math.round(parseDecimal(packPrice) * 100) });

  useEffect(() => {
    if (state?.success) onDone();
  }, [state, onDone]);


  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="kind" value={kind} />
      {supply && <input type="hidden" name="id" value={supply.id} />}
      <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr]">
        {kind === "EYE" ? (
          <div className="field">
            <label className="label" htmlFor={`eye-${supply?.id ?? "novo"}`}>
              Tamanho / tipo
            </label>
            <input
              id={`eye-${supply?.id ?? "novo"}`}
              className="input"
              name="name"
              required
              value={size}
              onChange={(e) => setSize(e.target.value)}
              placeholder="Ex.: 12 mm, olho de gato…"
              maxLength={80}
            />
            {/* atalhos: tocam e preenchem o campo */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {EYE_SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`rounded-full border-2 px-3 py-1 text-xs font-bold transition-colors ${
                    size === s ? "border-plum bg-lilac-200" : "border-plum/15 bg-white hover:border-plum/40"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <label className="field">
            <span className="label">{kind === "YARN" ? "Linha (tipo/cor)" : "Nome"}</span>
            <input
              className="input"
              name="name"
              required
              defaultValue={supply?.name ?? (kind === "STUFFING" ? "Fibra siliconada" : "")}
              placeholder={kind === "YARN" ? "Ex.: Chenille rosa" : "Ex.: Fibra siliconada"}
              maxLength={80}
            />
          </label>
        )}
        <label className="field">
          <span className="label">{k.packLabel}</span>
          <input className="input" name="packQuantity" inputMode="decimal" required value={packQuantity} onChange={(e) => setPackQuantity(e.target.value)} placeholder={kind === "EYE" ? "25" : kind === "YARN" ? "100" : "1.000"} />
        </label>
        <label className="field">
          <span className="label">Valor pago (R$)</span>
          <input className="input" name="packPrice" inputMode="decimal" required value={packPrice} onChange={(e) => setPackPrice(e.target.value)} placeholder={kind === "EYE" ? "18,00" : kind === "YARN" ? "21,65" : "32,00"} />
        </label>
      </div>
      <p className="text-sm">
        Valor unitário: <strong className="tabular-nums">{unit > 0 ? `${brlUnit(unit)}/${k.unit}` : "—"}</strong>
        {!supply && <span className="ml-2 text-plum-soft">{KIND_COPY[kind].example}</span>}
      </p>
      <FormMessage state={state?.error ? state : null} />
      <div className="flex gap-2">
        <SubmitButton className="btn btn-dark btn-sm" pendingText="Salvando…">
          {supply ? "Salvar" : "Cadastrar"}
        </SubmitButton>
        <button type="button" className="btn btn-light btn-sm" onClick={onDone}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
