// Funções de token compatíveis com o runtime Edge (usadas também no middleware).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "amg_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

export type SessionPayload = {
  userId: string;
  role: "ADMIN" | "CUSTOMER";
  name: string;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET não configurado (mínimo 16 caracteres) no arquivo .env");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (typeof payload.userId !== "string") return null;
    return {
      userId: payload.userId,
      role: payload.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
      name: String(payload.name ?? ""),
    };
  } catch {
    return null;
  }
}
