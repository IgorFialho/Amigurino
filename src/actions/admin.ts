"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { MAX_FEATURED, featuredLimitMessage, parseBRLToCents, slugify } from "@/lib/format";
import { cancelOrder } from "@/lib/orders";
import { DEFAULT_SETTINGS, invalidateSettings, type SettingKey } from "@/lib/settings";
import { invalidateCatalog } from "@/lib/catalog";
import { parseUploadedMedia, removeMedia } from "@/lib/uploads";
import { deleteMedia, isOwnUpload, uploadSignature } from "@/lib/cloudinary";

export type AdminState = { error?: string; success?: string } | null;

function refreshStore() {
  invalidateCatalog();
  invalidateSettings();
  revalidatePath("/", "layout");
}

async function uniqueProductSlug(base: string, ignoreId?: string) {
  const root = slugify(base) || "produto";
  let slug = root;
  for (let i = 2; ; i++) {
    const found = await db.product.findUnique({ where: { slug } });
    if (!found || found.id === ignoreId) return slug;
    slug = `${root}-${i}`;
  }
}

/* ===================== FOTOS E VÍDEOS ===================== */

/** Assinatura para o navegador enviar um arquivo direto ao Cloudinary. */
export async function getUploadSignature() {
  await requireAdmin();
  const sig = uploadSignature();
  if (!sig) return { error: "Armazenamento de fotos não configurado: adicione a variável CLOUDINARY_URL." } as const;
  return sig;
}

/** Apaga do Cloudinary um arquivo que foi enviado mas removido antes de salvar o produto. */
export async function discardUpload(url: string, publicId: string, kind: string) {
  await requireAdmin();
  if (!isOwnUpload(url)) return;
  const inUse = await db.productImage.findFirst({ where: { publicId } });
  if (!inUse) await deleteMedia(publicId, kind);
}

/* ===================== PRODUTOS ===================== */

/** Ainda cabe mais um destaque? (o próprio produto não conta, se já estiver destacado) */
async function canFeature(productId?: string) {
  const others = await db.product.count({ where: { featured: true, ...(productId ? { id: { not: productId } } : {}) } });
  return others < MAX_FEATURED;
}

const productSchema = z.object({
  name: z.string().trim().min(2, "Dê um nome ao produto."),
  slug: z.string().trim().optional(),
  description: z.string().trim().min(10, "Escreva uma descrição (mínimo 10 caracteres)."),
  categoryId: z.string().optional(),
  stock: z.coerce.number().int().min(0, "Estoque não pode ser negativo."),
  productionDays: z.coerce.number().int().min(0).max(120),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  size: z.string().trim().max(120).optional(),
  materials: z.string().trim().max(200).optional(),
  // frete: peça embalada (vazio = ainda não medido; obrigatório para publicar)
  weightGrams: z.number().int("Peso: use gramas inteiras (ex.: 350).").min(1).max(30000, "Peso máximo: 30.000 g (30 kg).").nullable(),
  lengthCm: z.number().min(1, "Medidas: mínimo de 1 cm.").max(100, "Cada medida pode ter no máximo 100 cm.").nullable(),
  widthCm: z.number().min(1, "Medidas: mínimo de 1 cm.").max(100, "Cada medida pode ter no máximo 100 cm.").nullable(),
  heightCm: z.number().min(1, "Medidas: mínimo de 1 cm.").max(100, "Cada medida pode ter no máximo 100 cm.").nullable(),
});

/** "12,5" → 12.5 · vazio → null · texto inválido → NaN (o zod recusa) */
function measure(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim().replace(",", ".");
  return s === "" ? null : Number(s);
}

export async function saveProduct(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = (formData.get("id") as string) || undefined;

  const measures = ["weightGrams", "lengthCm", "widthCm", "heightCm"].map((k) => measure(formData.get(k)));
  if (measures.some((n) => n != null && Number.isNaN(n))) return { error: "Peso e medidas: use só números (ex.: 25 ou 12,5)." };

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    description: formData.get("description"),
    categoryId: formData.get("categoryId") || undefined,
    stock: formData.get("stock") || 0,
    productionDays: formData.get("productionDays") || 0,
    status: formData.get("status"),
    size: formData.get("size") || undefined,
    materials: formData.get("materials") || undefined,
    weightGrams: measure(formData.get("weightGrams")),
    lengthCm: measure(formData.get("lengthCm")),
    widthCm: measure(formData.get("widthCm")),
    heightCm: measure(formData.get("heightCm")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const data = parsed.data;

  const priceCents = parseBRLToCents(formData.get("price") as string);
  if (priceCents == null || priceCents <= 0) return { error: "Informe um preço válido (ex.: 149,90)." };
  const compareAtRaw = formData.get("compareAt") as string;
  const compareAtCents = compareAtRaw ? parseBRLToCents(compareAtRaw) : null;
  if (compareAtRaw && compareAtCents == null) return { error: "Preço “de” inválido." };
  if (compareAtCents != null && compareAtCents <= priceCents)
    return { error: "O preço “de” precisa ser maior que o preço atual (é o valor riscado da promoção)." };

  const madeToOrder = formData.get("madeToOrder") === "on";
  const featured = formData.get("featured") === "on";
  if (featured && !(await canFeature(id))) return { error: featuredLimitMessage };

  // Imagens: ordem final das existentes + novos arquivos
  let keepIds: string[] = [];
  try {
    keepIds = JSON.parse((formData.get("imageOrder") as string) || "[]");
  } catch {
    keepIds = [];
  }
  // Arquivos novos já foram enviados pelo navegador ao Cloudinary; aqui chegam só os endereços.
  const newMedia = parseUploadedMedia(formData.get("newMedia"));
  if (data.status === "PUBLISHED" && [data.weightGrams, data.lengthCm, data.widthCm, data.heightCm].some((n) => n == null))
    return { error: "Para publicar, informe o peso e as medidas da embalagem na seção Frete (são usados no cálculo do frete)." };
  if (data.status === "PUBLISHED") {
    const keptPhotos = id ? await db.productImage.count({ where: { productId: id, id: { in: keepIds }, kind: "IMAGE" } }) : 0;
    if (keptPhotos + newMedia.filter((m) => m.kind === "IMAGE").length === 0) {
      return { error: "Adicione pelo menos uma foto antes de publicar (o vídeo não serve de capa)." };
    }
  }

  // Link da página (/produto/...): criado a partir do nome no cadastro e mantido nas edições,
  // para não quebrar links já compartilhados.
  const current = id ? await db.product.findUnique({ where: { id }, select: { slug: true } }) : null;
  const slug = data.slug ? await uniqueProductSlug(data.slug, id) : current?.slug ?? (await uniqueProductSlug(data.name, id));
  const fields = {
    name: data.name,
    slug,
    description: data.description,
    categoryId: data.categoryId || null,
    priceCents,
    compareAtCents,
    stock: data.stock,
    madeToOrder,
    productionDays: data.productionDays,
    status: data.status,
    featured,
    size: data.size || null,
    materials: data.materials || null,
    weightGrams: data.weightGrams,
    lengthCm: data.lengthCm,
    widthCm: data.widthCm,
    heightCm: data.heightCm,
  };

  let productId = id;
  let removed: { publicId: string | null; kind: string }[] = [];
  await db.$transaction(async (tx) => {
    if (id) {
      const existing = await tx.productImage.findMany({ where: { productId: id } });
      const toRemove = existing.filter((img) => !keepIds.includes(img.id));
      removed = toRemove;
      await tx.productImage.deleteMany({ where: { id: { in: toRemove.map((i) => i.id) } } });
      await tx.product.update({ where: { id }, data: fields });
      for (const [position, imgId] of keepIds.entries()) {
        await tx.productImage.updateMany({ where: { id: imgId, productId: id }, data: { position } });
      }
    } else {
      const created = await tx.product.create({ data: fields });
      productId = created.id;
    }
    if (newMedia.length) {
      await tx.productImage.createMany({
        data: newMedia.map((m, i) => ({
          url: m.url,
          publicId: m.publicId,
          kind: m.kind,
          productId: productId!,
          alt: data.name,
          position: keepIds.length + i,
        })),
      });
    }
  });
  await removeMedia(removed);

  refreshStore();
  if (!id) redirect(`/admin/produtos/${productId}?salvo=1`);
  return { success: "Produto salvo com sucesso!" };
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const product = await db.product.findUnique({ where: { id }, include: { images: true } });
  if (product) {
    await db.product.delete({ where: { id } });
    await removeMedia(product.images);
  }
  refreshStore();
  redirect("/admin/produtos");
}

export async function quickUpdateProduct(formData: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = String(formData.get("id"));
  const field = String(formData.get("field"));
  if (field === "featured") {
    // Recebe o valor desejado (true/false); sem ele, inverte o atual.
    const value = formData.get("value");
    const p = await db.product.findUnique({ where: { id }, select: { featured: true } });
    if (!p) return { error: "Produto não encontrado." };
    const next = value == null ? !p.featured : value === "true";
    if (next && !p.featured && !(await canFeature(id))) return { error: featuredLimitMessage };
    await db.product.update({ where: { id }, data: { featured: next } });
  } else if (field === "status") {
    const status = String(formData.get("value"));
    if (["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status)) {
      await db.product.update({ where: { id }, data: { status } });
    }
  }
  refreshStore();
  return null;
}

/* ===================== CATEGORIAS ===================== */

export async function saveCategory(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = (formData.get("id") as string) || undefined;
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const position = Number(formData.get("position")) || 0;
  if (name.length < 2) return { error: "Informe o nome da categoria." };

  const slug = slugify(name);
  const clash = await db.category.findUnique({ where: { slug } });
  if (clash && clash.id !== id) return { error: "Já existe uma categoria com esse nome." };

  if (id) await db.category.update({ where: { id }, data: { name, slug, description, position } });
  else await db.category.create({ data: { name, slug, description, position } });
  refreshStore();
  return { success: id ? "Categoria atualizada." : "Categoria criada." };
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  await db.category.delete({ where: { id: String(formData.get("id")) } });
  refreshStore();
}

/* ===================== PEDIDOS ===================== */

const ORDER_STATUSES = ["PENDING_PAYMENT", "PAID", "IN_PRODUCTION", "SHIPPED", "DELIVERED", "CANCELED"];

export async function updateOrder(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const trackingCode = String(formData.get("trackingCode") ?? "").trim().toUpperCase() || null;
  if (!ORDER_STATUSES.includes(status)) return { error: "Status inválido." };

  const order = await db.order.findUnique({ where: { id } });
  if (!order) return { error: "Pedido não encontrado." };
  if (order.status === "CANCELED" && status !== "CANCELED")
    return { error: "Pedidos cancelados não podem ser reabertos (o estoque já foi devolvido)." };

  if (status === "CANCELED" && order.status !== "CANCELED") {
    await cancelOrder(id);
    await db.order.update({ where: { id }, data: { trackingCode } });
  } else {
    await db.order.update({
      where: { id },
      data: {
        status,
        trackingCode,
        ...(status !== "PENDING_PAYMENT" && !order.paidAt ? { paidAt: new Date() } : {}),
      },
    });
  }
  revalidatePath("/admin", "layout");
  revalidatePath(`/pedido/${order.code}`);
  return { success: "Pedido atualizado." };
}

/* ===================== CLIENTES ===================== */

export async function toggleAdmin(formData: FormData) {
  const me = await requireAdmin();
  const id = String(formData.get("id"));
  if (id === me.id) return; // não remove o próprio acesso
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return;
  await db.user.update({ where: { id }, data: { role: user.role === "ADMIN" ? "CUSTOMER" : "ADMIN" } });
  revalidatePath("/admin/clientes");
}

/* ===================== CONFIGURAÇÕES ===================== */

const MONEY_KEYS: SettingKey[] = ["shippingFlatCents", "freeShippingMinCents"];

export async function saveSettings(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireAdmin();
  const entries: [SettingKey, string][] = [];
  for (const key of Object.keys(DEFAULT_SETTINGS) as SettingKey[]) {
    const raw = formData.get(key);
    if (raw == null) continue;
    let value = String(raw).trim();
    if (MONEY_KEYS.includes(key)) {
      const cents = value ? parseBRLToCents(value) : 0;
      if (cents == null) return { error: "Valores de frete inválidos." };
      value = String(cents);
    }
    if (key === "whatsapp") value = value.replace(/\D/g, "");
    if (key === "originCep") {
      value = value.replace(/\D/g, "");
      if (value && value.length !== 8) return { error: "O CEP de origem precisa ter 8 números." };
    }
    if (key === "shippingExtraDays") {
      const n = Number(value || 0);
      if (!Number.isInteger(n) || n < 0 || n > 60) return { error: "Dias para postar: use um número inteiro entre 0 e 60." };
      value = String(n);
    }
    if (key === "shippingBoxP" || key === "shippingBoxM" || key === "shippingBoxG") {
      const nums = value.split(/x/i).map((n) => Number(n.replace(",", ".")));
      if (nums.length !== 4 || !nums.every((n) => Number.isFinite(n) && n > 0))
        return { error: `Preencha as medidas e o peso da caixa ${key.slice(-1)} (números maiores que zero).` };
      if (nums[3] > 30) return { error: `O peso da caixa ${key.slice(-1)} está em kg — confira (ex.: 0,6).` };
      value = nums.join("x");
    }
    entries.push([key, value]);
  }
  await db.$transaction(
    entries.map(([key, value]) =>
      db.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
    ),
  );
  refreshStore();
  return { success: "Configurações salvas!" };
}
