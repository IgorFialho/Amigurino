"use client";

import { useEffect, useId, useRef, useState } from "react";

export type SelectOption = { value: string; label: string; hint?: string };

/**
 * Menu de seleção com o visual da marca (substitui o <select> nativo, cuja lista
 * aberta é desenhada pelo sistema e não aceita estilo).
 * Funciona em formulários: envia o valor num <input type="hidden" name=...>.
 * Teclado: ↑ ↓ Home End para navegar, Enter/Espaço para escolher, Esc para fechar,
 * e digitar uma letra pula para a opção que começa com ela.
 */
export function Select({
  name,
  options,
  value,
  defaultValue,
  onChange,
  disabled,
  className = "",
  buttonClassName = "",
  ariaLabel,
  submitOnChange = false,
}: {
  name?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  ariaLabel?: string;
  /** Envia o formulário assim que uma opção é escolhida (ex.: quantidade no carrinho). */
  submitOnChange?: boolean;
}) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === current));
  const selected = options[selectedIndex];

  // Fecha ao clicar fora
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Mantém a opção ativa visível ao navegar pelo teclado
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openMenu() {
    if (disabled) return;
    const r = button.current?.getBoundingClientRect();
    // Abre para cima quando não há espaço embaixo (ex.: perto da barra inferior no celular)
    setUp(!!r && window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom);
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(i: number) {
    const opt = options[i];
    if (!opt) return;
    setOpen(false);
    button.current?.focus();
    if (opt.value === current) return;
    if (value === undefined) setInner(opt.value);
    onChange?.(opt.value);
    if (submitOnChange && hidden.current) {
      hidden.current.value = opt.value;
      hidden.current.form?.requestSubmit();
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => Math.min(last, a + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (e.key.length === 1) {
          const k = e.key.toLowerCase();
          const i = options.findIndex((o, idx) => idx > active && o.label.toLowerCase().startsWith(k));
          const j = i >= 0 ? i : options.findIndex((o) => o.label.toLowerCase().startsWith(k));
          if (j >= 0) setActive(j);
        }
    }
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      {name && <input ref={hidden} type="hidden" name={name} value={current} />}
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={ariaLabel}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`input flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${
          open ? "border-lilac-500 ring-4 ring-lilac-200" : ""
        } ${buttonClassName}`}
      >
        <span className="truncate">{selected?.label ?? "Selecione…"}</span>
        <svg
          viewBox="0 0 24 24"
          className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute inset-x-0 z-50 max-h-64 min-w-max overflow-auto overscroll-contain rounded-2xl border-2 border-plum bg-white p-1.5 shadow-pop ${
            up ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          {options.map((o, i) => {
            const isSel = o.value === current;
            return (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={isSel}
                onPointerEnter={() => setActive(i)}
                onClick={(e) => {
                  // dentro de um <label>, o clique "reabriria" o menu — cancelamos isso
                  e.preventDefault();
                  choose(i);
                }}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] ${
                  i === active ? "bg-lilac-100" : ""
                } ${isSel ? "font-extrabold" : "font-semibold"}`}
              >
                <span>
                  {o.label}
                  {o.hint && <span className="block text-xs font-normal text-plum-soft">{o.hint}</span>}
                </span>
                {isSel && (
                  <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-lilac-600" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
