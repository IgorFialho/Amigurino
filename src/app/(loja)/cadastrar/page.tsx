import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";

export const metadata = { title: "Criar conta" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect("/conta");

  return (
    <AuthShell title="Vamos nos conhecer" subtitle="Crie sua conta em segundos para adotar seus bichinhos.">
      <RegisterForm next={next} />
      <p className="mt-6 text-center text-sm">
        Já tem conta?{" "}
        <Link href={`/entrar${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold underline decoration-lilac-500 decoration-2 underline-offset-4">
          Entrar
        </Link>
      </p>
    </AuthShell>
  );
}
