"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { getShippingOptions, type ShippingResult } from "@/actions/shipping";
import type { ShippingOption } from "@/lib/shipping";
import { formatBRL } from "@/lib/format";
import { Summary } from "./order-summary";

/* ---------- estado compartilhado do checkout (opções de frete e a escolhida) ---------- */

type Ctx = {
  subtotal: number;
  result: ShippingResult | null;
  loading: boolean;
  selected: ShippingOption | null;
  select: (id: string) => void;
  quote: (cep: string) => void;
};
const ShippingCtx = createContext<Ctx | null>(null);

export function ShippingProvider({ subtotal, children }: { subtotal: number; children: React.ReactNode }) {
  const [result, setResult] = useState<ShippingResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, startTransition] = useTransition();
  const lastCep = useRef("");

  const quote = (cep: string) => {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8) {
      lastCep.current = "";
      setResult(null);
      setSelectedId(null);
      return;
    }
    if (digits === lastCep.current) return;
    lastCep.current = digits;
    startTransition(async () => {
      const r = await getShippingOptions(digits);
      if (lastCep.current !== digits) return; // a pessoa já trocou o CEP
      setResult(r);
      setSelectedId(r.options[0]?.id ?? null); // começa pela mais barata
    });
  };

  const selected = result?.options.find((o) => o.id === selectedId) ?? null;
  return <ShippingCtx.Provider value={{ subtotal, result, loading, selected, select: setSelectedId, quote }}>{children}</ShippingCtx.Provider>;
}

function useShipping() {
  const ctx = useContext(ShippingCtx);
  if (!ctx) throw new Error("ShippingProvider ausente");
  return ctx;
}

export function LiveSummary() {
  const { subtotal, selected, loading } = useShipping();
  return <Summary subtotal={subtotal} shipping={selected ? selected.priceCents : null} total={subtotal + (selected?.priceCents ?? 0)} shippingHint={loading ? "calculando…" : "informe o CEP"} />;
}

export function LiveTotal() {
  const { subtotal, selected } = useShipping();
  return <>{formatBRL(subtotal + (selected?.priceCents ?? 0))}</>;
}

/** Etiqueta da faixa de envio (barato / médio / caro). */
const TIER_TONE: Record<string, string> = {
  Econômico: "bg-mint-100 text-mint-800",
  Padrão: "bg-sky-100 text-sky-800",
  Expresso: "bg-pink-100 text-pink-700",
  Premium: "bg-lilac-200 text-lilac-700",
};
function TierChip({ tier }: { tier: string }) {
  return (
    <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[0.7rem] font-black tracking-wide uppercase ${TIER_TONE[tier] ?? "bg-paper text-plum-soft"}`}>
      {tier}
    </span>
  );
}

const days = (d: number | null) => (d == null ? null : `${d} ${d === 1 ? "dia útil" : "dias úteis"}`);

/** Lista de opções de entrega (rádio) — dentro do formulário do checkout. */
export function ShippingPicker({ cep }: { cep: string }) {
  const { result, loading, selected, select, quote } = useShipping();

  useEffect(() => {
    const t = setTimeout(() => quote(cep), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cep]);

  return (
    <div className="space-y-3 sm:col-span-6">
      <span className="label">Forma de entrega</span>
      <input type="hidden" name="shippingOption" value={selected?.id ?? ""} />
      {cep.replace(/\D/g, "").length !== 8 ? (
        <p className="rounded-2xl border-2 border-dashed border-plum/15 bg-paper/50 px-4 py-3 text-sm text-plum-soft">Digite o CEP para ver as opções de entrega.</p>
      ) : loading && !result ? (
        <div className="space-y-2" aria-live="polite">
          {[0, 1].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-paper" />
          ))}
          <span className="sr-only">Calculando o frete…</span>
        </div>
      ) : result?.error ? (
        <p className="text-sm font-bold text-rose-700">{result.error}</p>
      ) : (
        <div role="radiogroup" aria-label="Forma de entrega" className={`space-y-2 transition-opacity ${loading ? "opacity-50" : ""}`}>
          {result?.options.map((o) => {
            const on = selected?.id === o.id;
            return (
              <label
                key={o.id}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-colors ${on ? "border-plum bg-lilac-100" : "border-plum/15 bg-white hover:border-plum/40"}`}
              >
                <input type="radio" name="shipping-choice" value={o.id} checked={on} onChange={() => select(o.id)} className="peer sr-only" />
                <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 border-plum ${on ? "bg-plum" : "bg-white"} peer-focus-visible:ring-4 peer-focus-visible:ring-lilac-200`}>
                  {on && <span className="size-2 rounded-full bg-cream" />}
                </span>
                <span className="min-w-0 flex-1">
                  {o.tier && <TierChip tier={o.tier} />}
                  <span className="block font-bold">
                    {o.company && <span className="text-plum-soft">{o.company} · </span>}
                    {o.name}
                  </span>
                  {days(o.days) && <span className="text-sm text-plum-soft">chega em até {days(o.days)}</span>}
                </span>
                <span className="text-right font-black tabular-nums">
                  {o.free ? (
                    <>
                      <span className="block text-mint-600">Grátis</span>
                      <span className="text-xs font-semibold text-plum-soft line-through">{formatBRL(o.originalCents)}</span>
                    </>
                  ) : (
                    formatBRL(o.priceCents)
                  )}
                </span>
              </label>
            );
          })}
          {result?.notice && <p className="text-sm text-plum-soft">{result.notice}</p>}
        </div>
      )}
    </div>
  );
}

/** Carrinho: "Calcular frete" só para consulta. */
export function ShippingEstimator() {
  const [cep, setCep] = useState("");
  const [result, setResult] = useState<ShippingResult | null>(null);
  const [loading, startTransition] = useTransition();
  const mask = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 8);
    return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  };
  const run = () => startTransition(async () => setResult(await getShippingOptions(cep)));

  return (
    <div className="mt-5 rounded-2xl bg-paper/70 p-4">
      <label htmlFor="cart-cep" className="label">
        Calcular frete
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="cart-cep"
          className="input min-w-0 flex-1"
          value={cep}
          onChange={(e) => setCep(mask(e.target.value))}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), run())}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
        />
        <button type="button" className="btn btn-light btn-sm shrink-0" onClick={run} disabled={loading || cep.replace(/\D/g, "").length !== 8}>
          {loading ? "…" : "Calcular"}
        </button>
      </div>
      {result?.error && <p className="mt-2 text-sm font-bold text-rose-700">{result.error}</p>}
      {result && !result.error && (
        <ul className="mt-3 space-y-1.5 text-sm" aria-live="polite">
          {result.options.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                {o.tier && <TierChip tier={o.tier} />}
                <strong className="block">{[o.company, o.name].filter(Boolean).join(" ")}</strong>
                {days(o.days) && <span className="text-plum-soft">até {days(o.days)}</span>}
              </span>
              <span className="font-black tabular-nums">{o.free ? <span className="text-mint-600">Grátis</span> : formatBRL(o.priceCents)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
