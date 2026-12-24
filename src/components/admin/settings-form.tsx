"use client";

import { useActionState } from "react";
import { saveSettings, type AdminState } from "@/actions/admin";
import { centsToInput } from "@/lib/format";
import { FormMessage, SubmitButton } from "../submit-button";

type Settings = Record<string, string>;

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action] = useActionState<AdminState, FormData>(saveSettings, null);
  const s = settings;

  return (
    <form action={action} className="space-y-6">
      <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
        <h2 className="mb-5 font-display text-xl font-semibold">Identidade</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome da loja" name="storeName" value={s.storeName} />
          <Field label="Nome da criadora" name="creatorName" value={s.creatorName} hint='Aparece em "Prazer, sou …"' />
          <Field label="Frase de apresentação" name="tagline" value={s.tagline} className="sm:col-span-2" />
          <label className="field sm:col-span-2">
            <span className="label">Sobre (história do ateliê)</span>
            <textarea className="input min-h-36" name="aboutText" defaultValue={s.aboutText} />
          </label>
          <Field label="Faixa de aviso no topo" name="announcement" value={s.announcement} className="sm:col-span-2" hint="Deixe vazio para esconder." />
        </div>
      </section>

      <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
        <h2 className="mb-5 font-display text-xl font-semibold">Contato</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="WhatsApp (com DDI e DDD)" name="whatsapp" value={s.whatsapp} placeholder="5511987654321" />
          <Field label="Instagram" name="instagram" value={s.instagram} placeholder="@amigurino" />
          <Field label="E-mail" name="contactEmail" value={s.contactEmail} placeholder="contato@…" />
        </div>
      </section>

      <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
        <h2 className="mb-5 font-display text-xl font-semibold">Frete</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Frete fixo (R$)" name="shippingFlatCents" value={centsToInput(Number(s.shippingFlatCents))} hint="Valor cobrado por pedido." />
          <Field
            label="Frete grátis a partir de (R$)"
            name="freeShippingMinCents"
            value={centsToInput(Number(s.freeShippingMinCents))}
            hint="Use 0 para desativar o frete grátis."
          />
        </div>
      </section>

      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark" pendingText="Salvando…">
        Salvar configurações
      </SubmitButton>
    </form>
  );
}

function Field({
  label,
  name,
  value,
  hint,
  placeholder,
  className = "",
}: {
  label: string;
  name: string;
  value: string;
  hint?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={`field ${className}`}>
      <span className="label">{label}</span>
      <input className="input" name={name} defaultValue={value} placeholder={placeholder} />
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}
