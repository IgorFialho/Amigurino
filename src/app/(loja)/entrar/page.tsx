import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(next?.startsWith("/") && !next.startsWith("//") ? next : user.role === "ADMIN" ? "/admin" : "/conta");

  return (
    <AuthShell title="Que bom te ver!" subtitle="Entre para acompanhar seus pedidos e finalizar compras.">
      <LoginForm next={next} />
      <p className="mt-6 text-center text-sm">
        Primeira vez por aqui?{" "}
        <Link href={`/cadastrar${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold underline decoration-lilac-500 decoration-2 underline-offset-4">
          Criar conta
        </Link>
      </p>
    </AuthShell>
  );
}
