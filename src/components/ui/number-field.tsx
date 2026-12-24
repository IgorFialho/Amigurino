"use client";

import { useRef } from "react";

/**
 * Campo numérico com botões − e + no estilo da marca
 * (as setinhas nativas do navegador ficam escondidas via CSS).
 */
export function NumberField({
  name,
  defaultValue,
  min,
  max,
  step = 1,
  ariaLabel,
  className = "",
}: {
  name: string;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  ariaLabel?: string;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);

  function bump(dir: 1 | -1) {
    const el = input.current;
    if (!el) return;
    const n = Number(el.value || 0) + dir * step;
    const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
    el.value = String(clamped);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  const btn =
    "grid size-11 shrink-0 place-items-center rounded-xl text-xl font-black transition-colors hover:bg-lilac-100 active:bg-lilac-200 disabled:opacity-30";

  return (
    <div
      className={`flex items-center gap-1 rounded-2xl border-2 border-plum/15 bg-white p-1 transition-colors focus-within:border-lilac-500 focus-within:ring-4 focus-within:ring-lilac-200 ${className}`}
    >
      <button type="button" className={btn} onClick={() => bump(-1)} aria-label="Diminuir">
        −
      </button>
      <input
        ref={input}
        type="number"
        inputMode="numeric"
        name={name}
        defaultValue={defaultValue}
        min={min}
        max={max}
        step={step}
        aria-label={ariaLabel}
        className="w-full min-w-0 bg-transparent text-center text-lg font-bold tabular-nums outline-none"
      />
      <button type="button" className={btn} onClick={() => bump(1)} aria-label="Aumentar">
        +
      </button>
    </div>
  );
}
