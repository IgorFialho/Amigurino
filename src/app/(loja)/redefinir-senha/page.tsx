import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/auth-forms";
import { findResetCode } from "@/lib/auth-codes";

export const metadata = { title: "Nova senha", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const valid = token ? await findResetCode(token) : null;

  if (!valid) {
    return (
      <AuthShell title="Link expirado" subtitle="Este link para criar uma nova senha expirou ou já foi usado.">
        <Link href="/esqueci-senha" className="btn btn-dark w-full">
          Pedir um novo link
        </Link>
        <p className="mt-6 text-center text-sm">
          <Link href="/entrar" className="font-bold underline decoration-lilac-500 decoration-2 underline-offset-4">
            Voltar para entrar
          </Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Crie uma nova senha" subtitle="Escolha uma senha nova para sua conta. Depois disso você já entra direto.">
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
