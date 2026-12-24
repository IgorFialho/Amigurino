"use client";

import { useActionState } from "react";
import { login, register, type FormState } from "@/actions/auth";
import { FormMessage, SubmitButton } from "./submit-button";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field">
        <span className="label">E-mail</span>
        <input className="input" type="email" name="email" required autoComplete="email" />
      </label>
      <label className="field">
        <span className="label">Senha</span>
        <input className="input" type="password" name="password" required autoComplete="current-password" />
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full" pendingText="Entrando…">
        Entrar
      </SubmitButton>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(register, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field">
        <span className="label">Nome</span>
        <input className="input" name="name" required autoComplete="name" />
      </label>
      <label className="field">
        <span className="label">E-mail</span>
        <input className="input" type="email" name="email" required autoComplete="email" />
      </label>
      <label className="field">
        <span className="label">WhatsApp / telefone</span>
        <input className="input" name="phone" required inputMode="tel" autoComplete="tel" placeholder="(11) 98765-4321" />
      </label>
      <label className="field">
        <span className="label">Senha</span>
        <input className="input" type="password" name="password" required minLength={8} autoComplete="new-password" />
        <span className="hint">Mínimo de 8 caracteres.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full" pendingText="Criando conta…">
        Criar minha conta
      </SubmitButton>
    </form>
  );
}
