"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Janelas de aviso/confirmação com o visual da marca (substituem alert() e confirm(),
 * que o navegador desenha do jeito dele).
 *
 *   if (await confirmDialog("Excluir?")) ...
 *   await alertDialog("Algo deu errado.")
 *
 * O <DialogHost /> fica no layout raiz e mostra uma janela por vez.
 */
type Request = {
  message: string;
  title?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  kind: "alert" | "confirm";
  resolve: (ok: boolean) => void;
};

let push: ((r: Request) => void) | null = null;
const queue: Request[] = [];

function open(r: Omit<Request, "resolve">) {
  return new Promise<boolean>((resolve) => {
    const req = { ...r, resolve };
    if (push) push(req);
    else queue.push(req);
  });
}

export function confirmDialog(
  message: string,
  opts: { title?: string; confirmText?: string; cancelText?: string; danger?: boolean } = {},
) {
  return open({ kind: "confirm", message, danger: true, ...opts });
}

export function alertDialog(message: string, opts: { title?: string; confirmText?: string } = {}) {
  return open({ kind: "alert", message, ...opts }).then(() => undefined);
}

export function DialogHost() {
  const [items, setItems] = useState<Request[]>([]);
  const ref = useRef<HTMLDialogElement>(null);
  const current = items[0];

  useEffect(() => {
    push = (r) => setItems((list) => [...list, r]);
    if (queue.length) setItems((list) => [...list, ...queue.splice(0)]);
    return () => {
      push = null;
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (current && d && !d.open) d.showModal();
  }, [current]);

  function finish(ok: boolean) {
    if (!current) return;
    current.resolve(ok);
    ref.current?.close();
    setItems((list) => list.slice(1));
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="amg-dialog-title"
      aria-describedby="amg-dialog-msg"
      onCancel={(e) => {
        e.preventDefault(); // Esc = cancelar
        finish(false);
      }}
      onClick={(e) => {
        if (e.target === ref.current) finish(false); // clique fora da caixa
      }}
      className="amg-dialog m-auto w-[min(26rem,calc(100vw-2rem))] rounded-[1.75rem] border-2 border-plum bg-cream p-0 text-plum shadow-pop-lg"
    >
      {current && (
        <div className="p-6">
          <div className="flex items-start gap-4">
            <span
              className={`grid size-11 shrink-0 place-items-center rounded-full border-2 border-plum text-xl font-black ${
                current.kind === "confirm" && current.danger ? "bg-pink-200" : "bg-lilac-200"
              }`}
              aria-hidden="true"
            >
              {current.kind === "confirm" ? "?" : "!"}
            </span>
            <div className="min-w-0 pt-1">
              <h2 id="amg-dialog-title" className="font-display text-xl font-semibold">
                {current.title ?? (current.kind === "confirm" ? "Tem certeza?" : "Atenção")}
              </h2>
              <p id="amg-dialog-msg" className="mt-1.5 leading-relaxed text-plum-soft">
                {current.message}
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {current.kind === "confirm" && (
              <button type="button" className="btn btn-light" onClick={() => finish(false)}>
                {current.cancelText ?? "Voltar"}
              </button>
            )}
            <button
              type="button"
              autoFocus
              className={`btn ${current.kind === "confirm" && current.danger ? "btn-danger" : "btn-dark"}`}
              onClick={() => finish(true)}
            >
              {current.confirmText ?? (current.kind === "confirm" ? "Sim, continuar" : "Entendi")}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
