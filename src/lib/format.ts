const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number) {
  return brl.format(cents / 100);
}

/** Converte "49,90" | "49.90" | "1.249,90" em centavos. */
export function parseBRLToCents(input: string | null | undefined): number | null {
  if (input == null) return null;
  const raw = String(input).trim().replace(/[R$\s]/g, "");
  if (!raw) return null;
  let normalized = raw;
  if (raw.includes(",")) normalized = raw.replace(/\./g, "").replace(",", ".");
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

export function centsToInput(cents: number | null | undefined) {
  if (cents == null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(
    new Date(date),
  );
}

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function onlyDigits(s: string) {
  return s.replace(/\D/g, "");
}

/** Quantos produtos podem ficar em destaque na página inicial ao mesmo tempo. */
export const MAX_FEATURED = 4;
export const featuredLimitMessage = `Você já tem ${MAX_FEATURED} produtos em destaque. Tire a estrela de um deles para destacar este.`;

export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: "Aguardando pagamento", tone: "bg-butter-200 text-butter-700" },
  PAID: { label: "Pago", tone: "bg-mint-100 text-mint-700" },
  IN_PRODUCTION: { label: "Em produção", tone: "bg-lilac-100 text-lilac-700" },
  SHIPPED: { label: "Enviado", tone: "bg-sky-100 text-sky-800" },
  DELIVERED: { label: "Entregue", tone: "bg-mint-200 text-mint-800" },
  CANCELED: { label: "Cancelado", tone: "bg-rose-100 text-rose-700" },
};

export const PRODUCT_STATUS: Record<string, { label: string; tone: string }> = {
  DRAFT: { label: "Rascunho", tone: "bg-butter-200 text-butter-700" },
  PUBLISHED: { label: "Publicado", tone: "bg-mint-100 text-mint-700" },
  ARCHIVED: { label: "Arquivado", tone: "bg-plum/10 text-plum-soft" },
};
