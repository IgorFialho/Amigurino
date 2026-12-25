import { db } from "@/lib/db";
import { emailStatus } from "@/lib/email";
import { melhorEnvioStatus } from "@/lib/shipping";

export const dynamic = "force-dynamic";

/**
 * Diagnóstico de implantação. Mostra apenas SE as variáveis existem (nunca os valores)
 * e se o banco responde.
 */
export async function GET() {
  const url = process.env.DATABASE_URL ?? "";
  const env = {
    DATABASE_URL: !!url,
    DATABASE_URL_formato: url ? (url.startsWith("postgresql://") || url.startsWith("postgres://") ? "ok" : "inválido (comece com postgresql:// e sem aspas)") : "ausente",
    DIRECT_URL: !!process.env.DIRECT_URL,
    AUTH_SECRET: (process.env.AUTH_SECRET ?? "").length >= 16,
    SITE_URL: process.env.SITE_URL ?? null,
    CLOUDINARY_URL: process.env.CLOUDINARY_URL ? (/^cloudinary:\/\/[^:]+:[^@]+@.+/.test(process.env.CLOUDINARY_URL.trim()) ? "ok" : "inválido (use cloudinary://chave:segredo@nuvem, sem aspas)") : false,
    MERCADOPAGO: !!process.env.MERCADOPAGO_ACCESS_TOKEN,
    BREVO_EMAIL: emailStatus(),
    MELHORENVIO: melhorEnvioStatus(),
  };

  let database: { ok: boolean; produtos?: number; erro?: string } = { ok: false };
  try {
    database = { ok: true, produtos: await db.product.count() };
  } catch (err) {
    const e = err as { name?: string; errorCode?: string; message?: string };
    const firstLine = (e.message ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .pop()
      ?.replace(/postgres(ql)?:\/\/[^\s]+/g, "[url oculta]")
      .slice(0, 240);
    database = { ok: false, erro: `${e.name ?? "Erro"}${e.errorCode ? ` ${e.errorCode}` : ""}: ${firstLine}` };
  }

  return Response.json({ ok: database.ok && env.AUTH_SECRET, env, database }, { status: database.ok ? 200 : 500 });
}
