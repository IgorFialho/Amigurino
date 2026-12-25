"use client";

import { useActionState, useRef, useState } from "react";
import { placeOrder, type CheckoutState } from "@/actions/checkout";
import { FormMessage, SubmitButton } from "./submit-button";
import { ShippingPicker } from "./checkout-shipping";

type Defaults = {
  customerName: string;
  customerPhone: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
};

function maskCep(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function CheckoutForm({ defaults, email, demo }: { defaults: Defaults; email: string; demo: boolean }) {
  const [state, action] = useActionState<CheckoutState, FormData>(placeOrder, null);
  const [addr, setAddr] = useState(defaults);
  const [cepStatus, setCepStatus] = useState<"idle" | "loading" | "error">("idle");
  const numberRef = useRef<HTMLInputElement>(null);

  const set = (key: keyof Defaults) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setAddr((a) => ({ ...a, [key]: e.target.value }));

  async function lookupCep(raw: string) {
    const cep = raw.replace(/\D/g, "");
    if (cep.length !== 8) return;
    setCepStatus("loading");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (data.erro) throw new Error("CEP não encontrado");
      setAddr((a) => ({
        ...a,
        street: data.logradouro || a.street,
        district: data.bairro || a.district,
        city: data.localidade || a.city,
        state: data.uf || a.state,
      }));
      setCepStatus("idle");
      numberRef.current?.focus();
    } catch {
      setCepStatus("error");
    }
  }

  return (
    <form action={action} className="space-y-6">
      <fieldset className="card space-y-5 p-6">
        <legend className="sr-only">Seus dados</legend>
        <h2 className="flex items-center gap-3 font-display text-2xl font-semibold">
          <Step n={1} /> Seus dados
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field sm:col-span-2">
            <span className="label">Nome completo</span>
            <input className="input" name="customerName" value={addr.customerName} onChange={set("customerName")} required autoComplete="name" />
          </label>
          <label className="field">
            <span className="label">E-mail</span>
            <input className="input bg-paper" value={email} disabled />
          </label>
          <label className="field">
            <span className="label">WhatsApp / telefone</span>
            <input
              className="input"
              name="customerPhone"
              value={addr.customerPhone}
              onChange={(e) => setAddr((a) => ({ ...a, customerPhone: maskPhone(e.target.value) }))}
              required
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 98765-4321"
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="card space-y-5 p-6">
        <legend className="sr-only">Endereço de entrega</legend>
        <h2 className="flex items-center gap-3 font-display text-2xl font-semibold">
          <Step n={2} /> Entrega
        </h2>
        <div className="grid gap-4 sm:grid-cols-6">
          <label className="field sm:col-span-2">
            <span className="label">CEP</span>
            <input
              className="input"
              name="cep"
              value={addr.cep}
              onChange={(e) => {
                const v = maskCep(e.target.value);
                setAddr((a) => ({ ...a, cep: v }));
                if (v.replace(/\D/g, "").length === 8) lookupCep(v);
              }}
              required
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="00000-000"
            />
            {cepStatus === "loading" && <span className="hint">Buscando endereço…</span>}
            {cepStatus === "error" && <span className="hint text-rose-700">Não achamos esse CEP — preencha à mão.</span>}
          </label>
          <label className="field sm:col-span-4">
            <span className="label">Rua</span>
            <input className="input" name="street" value={addr.street} onChange={set("street")} required autoComplete="address-line1" />
          </label>
          <label className="field sm:col-span-2">
            <span className="label">Número</span>
            <input ref={numberRef} className="input" name="number" value={addr.number} onChange={set("number")} required />
          </label>
          <label className="field sm:col-span-4">
            <span className="label">
              Complemento <span className="font-normal text-plum-soft">(opcional)</span>
            </span>
            <input className="input" name="complement" value={addr.complement} onChange={set("complement")} autoComplete="address-line2" />
          </label>
          <label className="field sm:col-span-2">
            <span className="label">Bairro</span>
            <input className="input" name="district" value={addr.district} onChange={set("district")} required />
          </label>
          <label className="field sm:col-span-3">
            <span className="label">Cidade</span>
            <input className="input" name="city" value={addr.city} onChange={set("city")} required autoComplete="address-level2" />
          </label>
          <label className="field sm:col-span-1">
            <span className="label">UF</span>
            <input
              className="input uppercase"
              name="state"
              value={addr.state}
              onChange={(e) => setAddr((a) => ({ ...a, state: e.target.value.toUpperCase().slice(0, 2) }))}
              required
              maxLength={2}
            />
          </label>
          <ShippingPicker cep={addr.cep} />
          <label className="field sm:col-span-6">
            <span className="label">
              Recadinho <span className="font-normal text-plum-soft">(opcional — é presente? quer um cartão?)</span>
            </span>
            <textarea className="input" name="notes" rows={3} />
          </label>
        </div>
      </fieldset>

      <fieldset className="card space-y-4 p-6">
        <legend className="sr-only">Pagamento</legend>
        <h2 className="flex items-center gap-3 font-display text-2xl font-semibold">
          <Step n={3} /> Pagamento
        </h2>
        {demo ? (
          <p className="rounded-2xl border-2 border-dashed border-pink-400 bg-pink-50 p-4 text-sm">
            <strong>Modo demonstração:</strong> o Mercado Pago ainda não foi configurado, então o pagamento será simulado
            na próxima tela. Nenhuma cobrança real acontece.
          </p>
        ) : (
          <p className="text-plum-soft">
            Você será levado(a) ao <strong>Mercado Pago</strong> para pagar com Pix, cartão de crédito ou boleto, em ambiente seguro.
          </p>
        )}
      </fieldset>

      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full text-lg" pendingText="Criando seu pedido…">
        {demo ? "Confirmar pedido" : "Ir para o pagamento"}
      </SubmitButton>
    </form>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="grid size-9 place-items-center rounded-full border-2 border-plum bg-lilac-300 text-base font-black not-italic">{n}</span>
  );
}
