import "server-only";
import { unstable_cache, revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "./db";

/**
 * Consultas da vitrine com cache no servidor.
 * O banco (Neon) fica nos EUA, então cada ida custa ~150ms+. Com o cache, as páginas
 * públicas respondem sem consultar o banco; o cache é invalidado sempre que algo muda
 * (produto salvo no painel, pedido criado/cancelado).
 */
export const CATALOG_TAG = "catalog";

export function invalidateCatalog() {
  try {
    revalidateTag(CATALOG_TAG);
  } catch {
    /* chamado fora de action/route — o cache expira sozinho pelo revalidate */
  }
}

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  priceCents: true,
  compareAtCents: true,
  stock: true,
  madeToOrder: true,
  productionDays: true,
  category: { select: { name: true } },
  // capa = primeira FOTO (vídeos aparecem só na galeria da página do produto)
  images: { where: { kind: "IMAGE" }, orderBy: { position: "asc" }, take: 1, select: { url: true, alt: true } },
} satisfies Prisma.ProductSelect;

const opts = { tags: [CATALOG_TAG], revalidate: 300 };

export const getCategories = unstable_cache(
  async () =>
    db.category.findMany({
      orderBy: { position: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: { select: { products: { where: { status: "PUBLISHED" } } } },
      },
    }),
  ["categories"],
  opts,
);

export const getHomeProducts = unstable_cache(
  async () => {
    const [featured, latest] = await Promise.all([
      db.product.findMany({
        where: { status: "PUBLISHED", featured: true },
        select: cardSelect,
        orderBy: { updatedAt: "desc" },
        take: 4,
      }),
      db.product.findMany({
        where: { status: "PUBLISHED" },
        select: cardSelect,
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);
    return { featured, latest };
  },
  ["home-products"],
  opts,
);

export type ShopQuery = { q: string; categoria: string; filtro: string; ordem: string };

const ORDER_BY: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  novidades: { createdAt: "desc" },
  "menor-preco": { priceCents: "asc" },
  "maior-preco": { priceCents: "desc" },
  nome: { name: "asc" },
};

const FILTER_WHERE: Record<string, Prisma.ProductWhereInput> = {
  "pronta-entrega": { madeToOrder: false, stock: { gt: 0 } },
  "sob-encomenda": { madeToOrder: true },
  promocao: { compareAtCents: { not: null } },
};

export const searchProducts = unstable_cache(
  async ({ q, categoria, filtro, ordem }: ShopQuery) =>
    db.product.findMany({
      where: {
        status: "PUBLISHED",
        ...(categoria ? { category: { slug: categoria } } : {}),
        ...(FILTER_WHERE[filtro] ?? {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: ORDER_BY[ordem] ?? ORDER_BY.novidades,
      select: cardSelect,
    }),
  ["search-products"],
  opts,
);

export const getProductPage = unstable_cache(
  async (slug: string) => {
    const product = await db.product.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        priceCents: true,
        compareAtCents: true,
        stock: true,
        madeToOrder: true,
        productionDays: true,
        materials: true,
        size: true,
        categoryId: true,
        category: { select: { name: true, slug: true } },
        images: { orderBy: { position: "asc" }, select: { id: true, url: true, alt: true, kind: true } },
      },
    });
    if (!product) return null;
    const related = await db.product.findMany({
      where: {
        status: "PUBLISHED",
        id: { not: product.id },
        ...(product.categoryId ? { categoryId: product.categoryId } : {}),
      },
      select: cardSelect,
      take: 4,
    });
    return { product, related };
  },
  ["product-page"],
  opts,
);

/** Slugs mais recentes — usados para pré-gerar as páginas de produto no build. */
export async function getPublishedSlugs() {
  const rows = await db.product.findMany({ where: { status: "PUBLISHED" }, select: { slug: true }, take: 100 });
  return rows.map((r) => r.slug);
}
