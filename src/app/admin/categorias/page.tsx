import { db } from "@/lib/db";
import { deleteCategory } from "@/actions/admin";
import { PageHeader, Panel, Empty } from "@/components/admin/ui";
import { CategoryForm } from "@/components/admin/category-form";
import { NewCategoryPanel } from "@/components/admin/new-category-panel";
import { SubmitButton } from "@/components/submit-button";

export const metadata = { title: "Categorias" };

export default async function AdminCategoriesPage() {
  const categories = await db.category.findMany({
    orderBy: { position: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <>
      <PageHeader title="Categorias" subtitle="Organize os bichinhos em grupos (ex.: Bebês, Bichos da floresta, Chaveiros)." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Panel title="Todas as categorias">
          {categories.length === 0 ? (
            <Empty>Nenhuma categoria ainda — crie a primeira em “Nova categoria”.</Empty>
          ) : (
            <ul className="space-y-3">
              {categories.map((c) => (
                <li key={c.id}>
                  <details className="group rounded-2xl border-2 border-plum/10 bg-paper/40 open:border-plum/30 open:bg-white">
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                      <span className="grid size-9 place-items-center rounded-full bg-lilac-200 text-sm font-black">{c.position}</span>
                      <span className="flex-1">
                        <span className="block font-bold">{c.name}</span>
                        <span className="text-xs text-plum-soft">
                          /{c.slug} · {c._count.products} produto(s)
                        </span>
                      </span>
                      <span className="text-sm font-bold text-plum-soft group-open:hidden">Editar</span>
                    </summary>
                    <div className="space-y-4 border-t-2 border-dashed border-plum/10 p-4">
                      <CategoryForm category={c} />
                      <form action={deleteCategory}>
                        <input type="hidden" name="id" value={c.id} />
                        <SubmitButton
                          className="text-sm font-bold text-rose-700 underline decoration-dotted underline-offset-4"
                          pendingText="Excluindo…"
                          confirm={`Excluir a categoria "${c.name}"? Os produtos dela ficarão sem categoria.`}
                        >
                          Excluir categoria
                        </SubmitButton>
                      </form>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <NewCategoryPanel />
      </div>
    </>
  );
}
