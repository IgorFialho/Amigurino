import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { boxFor, getSettings } from "@/lib/settings";

export const metadata = { title: "Novo produto" };

export default async function NewProductPage() {
  const [categories, settings] = await Promise.all([db.category.findMany({ orderBy: { position: "asc" } }), getSettings()]);
  const boxes = { P: boxFor("P", settings), M: boxFor("M", settings), G: boxFor("G", settings) };
  return (
    <>
      <PageHeader title="Novo produto" back={{ href: "/admin/produtos", label: "Produtos" }} />
      <ProductForm categories={categories} boxes={boxes} />
    </>
  );
}
