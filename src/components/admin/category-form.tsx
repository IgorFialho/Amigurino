"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveCategory, type AdminState } from "@/actions/admin";
import { FormMessage, SubmitButton } from "../submit-button";
import { NumberField } from "../ui/number-field";

type Category = { id: string; name: string; description: string | null; position: number };

export function CategoryForm({ category, onCreated }: { category?: Category; onCreated?: () => void }) {
  const [state, action] = useActionState<AdminState, FormData>(saveCategory, null);
  const ref = useRef<HTMLFormElement>(null);
  const onCreatedRef = useRef(onCreated);
  onCreatedRef.current = onCreated;
  useEffect(() => {
    if (state?.success && !category) {
      ref.current?.reset();
      onCreatedRef.current?.();
    }
  }, [state, category]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      {category && <input type="hidden" name="id" value={category.id} />}
      <label className="field">
        <span className="label">Nome</span>
        <input className="input" name="name" required defaultValue={category?.name} placeholder="Ex.: Bichos da floresta" />
      </label>
      <label className="field">
        <span className="label">Descrição</span>
        <textarea className="input min-h-20" name="description" defaultValue={category?.description ?? ""} placeholder="Opcional — aparece no topo da categoria" />
      </label>
      <label className="field">
        <span className="label">Ordem</span>
        <NumberField name="position" min={0} defaultValue={category?.position ?? 0} ariaLabel="Posição" />
        <span className="hint">Números menores aparecem primeiro.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary btn-sm" pendingText="Salvando…">
        {category ? "Salvar" : "Criar categoria"}
      </SubmitButton>
    </form>
  );
}
