"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register, requestPasswordReset, resetPassword, type FormState } from "@/actions/auth";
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
      <div className="field">
        <div className="flex items-baseline justify-between gap-3">
          <label className="label" htmlFor="login-password">
            Senha
          </label>
          <Link href="/esqueci-senha" className="text-sm font-bold text-plum-soft underline decoration-dotted underline-offset-4 hover:text-plum">
            Esqueci minha senha
          </Link>
        </div>
        <input id="login-password" className="input" type="password" name="password" required autoComplete="current-password" />
      </div>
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

/* ---------- esqueci minha senha ---------- */

export function ForgotPasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, null);
  if (state?.success) {
    return (
      <div className="space-y-6">
        <p className="rounded-2xl border-2 border-mint-300 bg-mint-50 px-4 py-4 text-mint-800">
          <strong className="block">Pronto! 💌</strong>
          {state.success}
        </p>
        <Link href="/entrar" className="btn btn-light w-full">
          Voltar para entrar
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <label className="field">
        <span className="label">E-mail da sua conta</span>
        <input className="input" type="email" name="email" required autoComplete="email" autoFocus />
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full" pendingText="Enviando…">
        Enviar link para nova senha
      </SubmitButton>
    </form>
  );
}

/* ---------- nova senha ---------- */

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetPassword, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <label className="field">
        <span className="label">Nova senha</span>
        <input className="input" type="password" name="password" required minLength={8} autoComplete="new-password" autoFocus />
        <span className="hint">Mínimo de 8 caracteres.</span>
      </label>
      <label className="field">
        <span className="label">Repita a nova senha</span>
        <input className="input" type="password" name="confirm" required minLength={8} autoComplete="new-password" />
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full" pendingText="Salvando…">
        Salvar nova senha e entrar
      </SubmitButton>
    </form>
  );
}
