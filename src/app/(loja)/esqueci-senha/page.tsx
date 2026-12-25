import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/auth-forms";

export const metadata = { title: "Esqueci minha senha" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Esqueceu a senha?" subtitle="Acontece! Informe o e-mail da sua conta e enviamos um link para criar uma nova.">
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm">
        Lembrou?{" "}
        <Link href="/entrar" className="font-bold underline decoration-lilac-500 decoration-2 underline-offset-4">
          Entrar
        </Link>
      </p>
    </AuthShell>
  );
}
