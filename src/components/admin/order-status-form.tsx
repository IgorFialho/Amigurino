"use client";

import { useActionState, useState } from "react";
import { updateOrder, type AdminState } from "@/actions/admin";
import { ORDER_STATUS } from "@/lib/format";
import { FormMessage, SubmitButton } from "../submit-button";

export function OrderStatusForm({ id, status, trackingCode }: { id: string; status: string; trackingCode: string }) {
  const [state, action] = useActionState<AdminState, FormData>(updateOrder, null);
  const [next, setNext] = useState(status);
  const canceled = status === "CANCELED";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <label className="field">
        <span className="label">Status</span>
        <select className="input" name="status" value={next} onChange={(e) => setNext(e.target.value)} disabled={canceled}>
          {Object.entries(ORDER_STATUS).map(([key, s]) => (
            <option key={key} value={key}>
              {s.label}
            </option>
          ))}
        </select>
        {canceled && <input type="hidden" name="status" value="CANCELED" />}
      </label>
      {next === "CANCELED" && !canceled && (
        <p className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-800">
          Cancelar devolve ao estoque os itens de pronta entrega. Se a cliente já pagou, faça o reembolso no Mercado Pago.
        </p>
      )}
      <label className="field">
        <span className="label">Código de rastreio</span>
        <input className="input font-mono uppercase" name="trackingCode" defaultValue={trackingCode} placeholder="AA123456789BR" />
        <span className="hint">Aparece para a cliente na página do pedido.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton
        className="btn btn-dark w-full"
        pendingText="Salvando…"
        confirm={next === "CANCELED" && !canceled ? "Cancelar este pedido? Essa ação não pode ser desfeita." : undefined}
      >
        Salvar
      </SubmitButton>
    </form>
  );
}
