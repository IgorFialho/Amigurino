"use client";

import { useEffect, useRef, useState } from "react";
import { Panel } from "./ui";
import { CategoryForm } from "./category-form";

/**
 * "Nova categoria". No computador fica sempre visível ao lado da lista; no celular
 * aparece no topo só depois de tocar no botão (e some de novo ao criar ou fechar).
 */
export function NewCategoryPanel() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) wrap.current?.querySelector<HTMLInputElement>("input[name=name]")?.focus();
  }, [open]);

  return (
    <div ref={wrap} className="order-first h-fit xl:order-none">
      {!open && (
        <button type="button" className="btn btn-primary w-full xl:hidden" onClick={() => setOpen(true)}>
          ＋ Nova categoria
        </button>
      )}
      <div className={open ? "" : "hidden xl:block"}>
        <Panel
          title="Nova categoria"
          action={
            <button type="button" className="text-sm font-bold text-plum-soft underline decoration-dotted underline-offset-4 xl:hidden" onClick={() => setOpen(false)}>
              Fechar
            </button>
          }
        >
          <CategoryForm onCreated={() => setOpen(false)} />
        </Panel>
      </div>
    </div>
  );
}
