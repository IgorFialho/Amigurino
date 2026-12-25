"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { login, register, requestPasswordReset, resetPassword, type FormState } from "@/actions/auth";
import { FormMessage, SubmitButton } from "./submit-button";
import { signalAuth } from "./auth-characters";

/** Avisa os bichinhos da tela quando o formulário volta com erro ou sucesso. */
function useAuthSignals(state: FormState) {
  useEffect(() => {
    if (state?.error) signalAuth({ type: "error" });
    else if (state?.success) signalAuth({ type: "success" });
  }, [state]);
}

/** Campo de senha com botão de olho (mostrar/esconder). */
function PasswordInput({ id, name, autoComplete, minLength, autoFocus }: { id?: string; name: string; autoComplete: string; minLength?: number; autoFocus?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        className="input pr-14"
        type={visible ? "text" : "password"}
        name={name}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        data-secret="true"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()} /* mantém o foco no campo */
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Esconder senha" : "Mostrar senha"}
        aria-pressed={visible}
        className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-plum-soft transition-colors hover:bg-lilac-100 hover:text-plum"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {!visible && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, null);
  // controlado: o e-mail continua preenchido depois de uma senha errada
  const [email, setEmail] = useState("");
  useAuthSignals(state);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field">
        <span className="label">E-mail</span>
        <input className="input" type="email" name="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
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
        <PasswordInput id="login-password" name="password" autoComplete="current-password" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full" pendingText="Entrando…">
        Entrar
      </SubmitButton>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(register, null);
  const [, startTransition] = useTransition();
  useAuthSignals(state);
  return (
    // onSubmit (em vez de action): se o servidor recusar, os campos continuam preenchidos
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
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
      <div className="field">
        <label className="label" htmlFor="register-password">
          Senha
        </label>
        <PasswordInput id="register-password" name="password" minLength={8} autoComplete="new-password" />
        <span className="hint">Mínimo de 8 caracteres.</span>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full" pendingText="Criando conta…" pending={pending}>
        Criar minha conta
      </SubmitButton>
    </form>
  );
}

/* ---------- esqueci minha senha ---------- */

export function ForgotPasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, null);
  useAuthSignals(state);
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
  useAuthSignals(state);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div className="field">
        <label className="label" htmlFor="reset-password">
          Nova senha
        </label>
        <PasswordInput id="reset-password" name="password" minLength={8} autoComplete="new-password" autoFocus />
        <span className="hint">Mínimo de 8 caracteres.</span>
      </div>
      <div className="field">
        <label className="label" htmlFor="reset-confirm">
          Repita a nova senha
        </label>
        <PasswordInput id="reset-confirm" name="confirm" minLength={8} autoComplete="new-password" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-dark w-full" pendingText="Salvando…">
        Salvar nova senha e entrar
      </SubmitButton>
    </form>
  );
}
