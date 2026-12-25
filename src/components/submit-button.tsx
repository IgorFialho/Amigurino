"use client";

import { useFormStatus } from "react-dom";
import { confirmDialog } from "./ui/dialog";

export function SubmitButton({
  children,
  pendingText = "Aguarde…",
  className = "btn btn-primary",
  confirm,
  disabled,
  pending: pendingProp,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string; confirm?: string; pending?: boolean }) {
  // formulários que enviam por onSubmit (sem limpar os campos) informam o "enviando" por aqui
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button
      // Com confirmação, o botão NÃO é de envio: assim, se for tocado antes de a página
      // terminar de carregar o JavaScript, nada acontece (antes, excluía sem perguntar).
      type={confirm ? "button" : "submit"}
      className={className}
      {...rest}
      disabled={pending || disabled}
      onClick={async (e) => {
        if (!confirm) return;
        // pergunta numa janela da marca; só envia o formulário se a pessoa confirmar
        const form = e.currentTarget.form;
        if (await confirmDialog(confirm)) form?.requestSubmit();
      }}
    >
      {pending ? (
        <>
          <svg viewBox="0 0 24 24" className="size-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
          </svg>
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function FormMessage({ state }: { state?: { error?: string; success?: string } | null }) {
  if (!state?.error && !state?.success) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`rounded-2xl border-2 px-4 py-3 text-sm font-bold ${
        state.error ? "border-rose-300 bg-rose-50 text-rose-800" : "border-mint-300 bg-mint-50 text-mint-800"
      }`}
    >
      {state.error ?? state.success}
    </p>
  );
}
