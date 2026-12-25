"use client";

import { useActionState, useState } from "react";
import { saveSettings, type AdminState } from "@/actions/admin";
import { centsToInput } from "@/lib/format";
import { FormMessage, SubmitButton } from "../submit-button";

type Settings = Record<string, string>;

export function SettingsForm({ settings, melhorEnvio }: { settings: Settings; melhorEnvio: string | false }) {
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
        <h2 className="mb-1 font-display text-xl font-semibold">Frete</h2>
        <p className="mb-5 text-sm text-plum-soft">
          {melhorEnvio === "ok" || melhorEnvio === "ok (sandbox)" ? (
            <>
              <span className="chip mr-1 bg-mint-100 text-mint-700">Melhor Envio ativo{melhorEnvio === "ok (sandbox)" ? " · teste" : ""}</span> o frete é calculado pelo CEP da cliente.
            </>
          ) : melhorEnvio ? (
            <>
              <span className="chip mr-1 bg-butter-100 text-butter-700">Quase lá</span> {melhorEnvio}.
            </>
          ) : (
            <>
              <span className="chip mr-1 bg-pink-100 text-pink-700">Frete fixo</span> configure o token do Melhor Envio para calcular pelo CEP.
            </>
          )}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="CEP de onde as peças saem" name="originCep" value={s.originCep} placeholder="00000-000" hint="Usado no cálculo do frete." />
          <Field label="Dias para postar" name="shippingExtraDays" value={s.shippingExtraDays} hint="Somados ao prazo da transportadora." />
          <Field
            label="Frete grátis a partir de (R$)"
            name="freeShippingMinCents"
            value={centsToInput(Number(s.freeShippingMinCents))}
            hint="A opção de entrega mais barata sai de graça. Use 0 para desativar."
          />
          <Field
            label="Frete fixo (R$)"
            name="shippingFlatCents"
            value={centsToInput(Number(s.shippingFlatCents))}
            hint="Usado só se o cálculo automático não estiver disponível."
          />
        </div>
        <h3 className="mt-6 mb-1 font-bold">Caixas</h3>
        <p className="mb-3 text-sm text-plum-soft">Medidas da caixa já montada e peso com a peça e a embalagem. Cada produto escolhe uma delas.</p>
        <div className="space-y-3">
          <BoxField size="P" name="shippingBoxP" value={s.shippingBoxP} label="P · pequena" />
          <BoxField size="M" name="shippingBoxM" value={s.shippingBoxM} label="M · média" />
          <BoxField size="G" name="shippingBoxG" value={s.shippingBoxG} label="G · grande" />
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

/** Caixa do frete: comprimento × largura × altura (cm) e peso (kg), salvos juntos como "CxLxAxPeso". */
function BoxField({ size, name, value, label }: { size: string; name: string; value: string; label: string }) {
  const parts = (value || "").split(/x/i);
  const [v, setV] = useState({ l: parts[0] ?? "", w: parts[1] ?? "", h: parts[2] ?? "", kg: (parts[3] ?? "").replace(".", ",") });
  const joined = [v.l, v.w, v.h, v.kg.replace(",", ".")].join("x");
  const cell = (key: keyof typeof v, aria: string, unit: string) => (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">{aria}</span>
      <input
        className="input pr-9 text-center tabular-nums"
        inputMode="decimal"
        value={v[key]}
        onChange={(e) => setV((o) => ({ ...o, [key]: e.target.value.replace(/[^\d.,]/g, "") }))}
        aria-label={`Caixa ${size}: ${aria}`}
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-bold text-plum-soft">{unit}</span>
    </label>
  );
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper/60 p-3 sm:flex-nowrap">
      <input type="hidden" name={name} value={joined} />
      <span className="w-full font-bold sm:w-28 sm:shrink-0">{label}</span>
      {cell("l", "comprimento", "cm")}
      <span className="text-plum-soft">×</span>
      {cell("w", "largura", "cm")}
      <span className="text-plum-soft">×</span>
      {cell("h", "altura", "cm")}
      {cell("kg", "peso", "kg")}
    </div>
  );
}
