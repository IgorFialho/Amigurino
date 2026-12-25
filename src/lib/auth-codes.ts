import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db";

/**
 * Links de "nova senha". O link leva `<userId>.<segredo>`; no banco fica só o HMAC
 * do segredo, então nem quem lê o banco consegue montar um link válido.
 */
const PURPOSE = "RESET_PASSWORD";
export const RESET_TTL_MIN = 60;
const RESEND_COOLDOWN_S = 60;
const MAX_SENDS_PER_HOUR = 5;

function hashSecret(userId: string, secretPart: string) {
  const key = process.env.AUTH_SECRET;
  if (!key || key.length < 16) throw new Error("AUTH_SECRET não configurado");
  return createHmac("sha256", key).update(`${PURPOSE}:${userId}:${secretPart}`).digest("hex");
}

function sameHash(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Cria um link novo (invalida os anteriores). Retorna o token só aqui, para ir no e-mail.
 * Limites: 1 pedido por minuto e 5 por hora para a mesma conta (evita encher a caixa de alguém).
 */
export async function issueResetToken(userId: string): Promise<{ token: string } | { limited: true }> {
  const last = await db.authCode.findFirst({ where: { userId, purpose: PURPOSE }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (last && Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_S * 1000) return { limited: true };
  const recent = await db.authCode.count({ where: { userId, purpose: PURPOSE, createdAt: { gt: new Date(Date.now() - 3600_000) } } });
  if (recent >= MAX_SENDS_PER_HOUR) return { limited: true };

  const secretPart = randomBytes(32).toString("base64url");
  await db.$transaction([
    db.authCode.updateMany({ where: { userId, purpose: PURPOSE, usedAt: null }, data: { usedAt: new Date() } }),
    // limpeza: pedidos com mais de 1 dia não servem para nada
    db.authCode.deleteMany({ where: { userId, createdAt: { lt: new Date(Date.now() - 86_400_000) } } }),
    db.authCode.create({ data: { userId, purpose: PURPOSE, codeHash: hashSecret(userId, secretPart), expiresAt: new Date(Date.now() + RESET_TTL_MIN * 60_000) } }),
  ]);
  return { token: `${userId}.${secretPart}` };
}

/** Desfaz o último link criado (o e-mail não pôde ser enviado). */
export async function discardLatestResetToken(userId: string) {
  const last = await db.authCode.findFirst({ where: { userId, purpose: PURPOSE }, orderBy: { createdAt: "desc" }, select: { id: true } });
  if (last) await db.authCode.delete({ where: { id: last.id } });
}

/** Encontra o pedido válido para o token do link (sem consumir). */
export async function findResetCode(token: string) {
  const [userId, secretPart] = token.split(".");
  if (!userId || !secretPart) return null;
  const row = await db.authCode.findFirst({ where: { userId, purpose: PURPOSE, usedAt: null }, orderBy: { createdAt: "desc" } });
  if (!row || row.expiresAt < new Date()) return null;
  if (!sameHash(row.codeHash, hashSecret(userId, secretPart))) return null;
  return row;
}
