"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { emailEnabled, resetPasswordMessage, sendEmail } from "@/lib/email";
import { discardLatestResetToken, findResetCode, issueResetToken } from "@/lib/auth-codes";
import { siteUrl } from "@/lib/payments";

export type FormState = { error?: string; success?: string } | null;

function safeNext(next: FormDataEntryValue | null, fallback: string) {
  const value = typeof next === "string" ? next : "";
  // só aceita caminhos internos
  return value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe a senha."),
});

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user && (await bcrypt.compare(parsed.data.password, user.passwordHash));
  if (!user || !ok) return { error: "E-mail ou senha incorretos." };

  await createSession({ userId: user.id, role: user.role === "ADMIN" ? "ADMIN" : "CUSTOMER", name: user.name });
  redirect(safeNext(formData.get("next"), user.role === "ADMIN" ? "/admin" : "/conta"));
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome."),
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  phone: z.string().trim().min(10, "Informe um telefone com DDD."),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { error: "Já existe uma conta com este e-mail. Que tal entrar?" };

  const user = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash: await bcrypt.hash(parsed.data.password, 10),
    },
  });
  await createSession({ userId: user.id, role: "CUSTOMER", name: user.name });
  redirect(safeNext(formData.get("next"), "/conta"));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

/* ===================== ESQUECI MINHA SENHA ===================== */

const SENT_MESSAGE = "Se existir uma conta com este e-mail, você vai receber um link para criar uma nova senha em instantes. Confira também a caixa de spam.";

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  if (!email.success) return { error: "Informe um e-mail válido." };
  if (!emailEnabled()) return { error: "A recuperação de senha por e-mail ainda não está disponível. Fale com a gente pelo WhatsApp." };

  const user = await db.user.findUnique({ where: { email: email.data }, select: { id: true, name: true, email: true } });
  // a resposta é sempre a mesma: não revela se o e-mail tem conta
  if (!user) return { success: SENT_MESSAGE };

  const issued = await issueResetToken(user.id);
  if (!("token" in issued)) return { success: SENT_MESSAGE }; // pedido repetido: o e-mail anterior já está a caminho
  const link = `${siteUrl()}/redefinir-senha?token=${encodeURIComponent(issued.token)}`;
  try {
    await sendEmail({ to: { email: user.email, name: user.name }, ...resetPasswordMessage(user.name, link) });
  } catch (err) {
    console.error("Falha ao enviar o link de nova senha:", (err as Error).message);
    await discardLatestResetToken(user.id);
    return { error: "Não conseguimos enviar o e-mail agora. Tente de novo em instantes." };
  }
  return { success: SENT_MESSAGE };
}

const resetSchema = z
  .object({
    token: z.string().min(10),
    password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "As duas senhas não são iguais.", path: ["confirm"] });

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse({ token: formData.get("token"), password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const row = await findResetCode(parsed.data.token);
  if (!row) return { error: "Este link expirou ou já foi usado. Peça um novo em “Esqueci minha senha”." };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const [, user] = await db.$transaction([
    db.authCode.updateMany({ where: { userId: row.userId, purpose: "RESET_PASSWORD", usedAt: null }, data: { usedAt: new Date() } }),
    // abrir o link prova que o e-mail é da pessoa: fica registrado como confirmado
    db.user.update({ where: { id: row.userId }, data: { passwordHash, emailVerifiedAt: new Date() } }),
  ]);
  await createSession({ userId: user.id, role: user.role === "ADMIN" ? "ADMIN" : "CUSTOMER", name: user.name });
  redirect(user.role === "ADMIN" ? "/admin" : "/conta");
}
