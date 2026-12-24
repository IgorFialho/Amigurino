"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";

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
