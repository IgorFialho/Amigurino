import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Novo produto" };

export default async function NewProductPage() {
  const categories = await db.category.findMany({ orderBy: { position: "asc" } });
  return (
    <>
      <PageHeader title="Novo produto" back={{ href: "/admin/produtos", label: "Produtos" }} />
      <ProductForm categories={categories} />
    </>
  );
}
