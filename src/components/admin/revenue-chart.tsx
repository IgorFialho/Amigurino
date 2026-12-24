"use client";

import { useState } from "react";

type Point = { label: string; weekday: string; cents: number; orders: number };

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlShort = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });

/** Barras de série única (faturamento diário), com tooltip ao passar o mouse/tocar. */
export function RevenueChart({ data }: { data: Point[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.cents), 1);
  const total = data.reduce((s, d) => s + d.cents, 0);
  // Escala "bonita" para a grade
  const step = niceStep(max / 3);
  const top = Math.max(step * 3, step);
  const ticks = [0, step, step * 2, step * 3];

  if (total === 0) {
    return (
      <p className="rounded-2xl border-2 border-dashed border-plum/15 p-8 text-center text-plum-soft">
        Ainda sem vendas pagas nos últimos {data.length} dias.
      </p>
    );
  }

  return (
    <div>
      <p className="mb-4 text-sm text-plum-soft">
        Total do período: <strong className="text-plum">{brl.format(total / 100)}</strong>
      </p>
      <div className="relative grid grid-cols-[auto_1fr] gap-3">
        {/* eixo Y */}
        <div className="relative h-52 w-14 text-right text-[0.7rem] text-plum-soft tabular-nums">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}>
              {brlShort.format(t / 100)}
            </span>
          ))}
        </div>
        <div className="relative h-52">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-plum/10" style={{ bottom: `${(t / top) * 100}%` }} aria-hidden="true" />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <button
                key={d.label}
                type="button"
                className="group relative flex h-full flex-1 items-end justify-center focus:outline-none"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${d.weekday} ${d.label}: ${brl.format(d.cents / 100)}, ${d.orders} pedido(s)`}
              >
                <span
                  className={`block w-full max-w-7 rounded-t-[4px] transition-colors ${hover === i ? "bg-lilac-700" : "bg-lilac-500"}`}
                  style={{ height: d.cents ? `max(3px, ${(d.cents / top) * 100}%)` : "0" }}
                />
                {hover === i && (
                  <span className="pointer-events-none absolute bottom-full z-10 mb-2 w-max rounded-xl bg-plum px-3 py-2 text-left text-xs text-cream shadow-lg">
                    <span className="block font-bold capitalize">
                      {d.weekday} · {d.label}
                    </span>
                    <span className="block">{brl.format(d.cents / 100)}</span>
                    <span className="block text-lilac-200">
                      {d.orders} {d.orders === 1 ? "pedido" : "pedidos"}
                    </span>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        <div />
        <div className="flex gap-[2px] text-[0.65rem] text-plum-soft tabular-nums">
          {data.map((d, i) => (
            <span key={d.label} className="flex-1 text-center">
              {i % 2 === 0 || i === data.length - 1 ? d.label : ""}
            </span>
          ))}
        </div>
      </div>
      <details className="group mt-4 text-sm">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 font-bold text-plum-soft">
          Ver em tabela
          <svg viewBox="0 0 24 24" className="size-3.5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <table className="mt-2 w-full max-w-md text-left">
          <thead>
            <tr className="text-plum-soft">
              <th className="py-1 font-bold">Dia</th>
              <th className="py-1 text-right font-bold">Pedidos</th>
              <th className="py-1 text-right font-bold">Faturamento</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-plum/10">
                <td className="py-1 capitalize">
                  {d.weekday} {d.label}
                </td>
                <td className="py-1 text-right tabular-nums">{d.orders}</td>
                <td className="py-1 text-right tabular-nums">{brl.format(d.cents / 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function niceStep(raw: number) {
  if (raw <= 0) return 100;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * pow;
}
