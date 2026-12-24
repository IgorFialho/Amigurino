"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveProduct, type AdminState } from "@/actions/admin";
import { centsToInput, slugify } from "@/lib/format";
import { FormMessage, SubmitButton } from "../submit-button";

type Category = { id: string; name: string };
type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  madeToOrder: boolean;
  productionDays: number;
  status: string;
  featured: boolean;
  materials: string | null;
  size: string | null;
  categoryId: string | null;
  images: { id: string; url: string }[];
};

type NewImage = { file: File; preview: string };

// A Vercel aceita no máximo 4,5 MB por requisição; deixamos margem para o resto do formulário.
const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 1600;

/** Reduz a foto no navegador (máx. 1600px, WebP) antes de enviar. */
async function shrinkImage(file: File): Promise<File> {
  if (file.type === "image/gif") return file; // mantém animação
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
}

export function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const [state, action] = useActionState<AdminState, FormData>(saveProduct, null);
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [madeToOrder, setMadeToOrder] = useState(product?.madeToOrder ?? false);
  const [images, setImages] = useState(product?.images ?? []);
  const [newImages, setNewImages] = useState<NewImage[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Mantém o estado das fotos sincronizado depois de salvar
  useEffect(() => {
    if (state?.success) {
      setImages(product?.images ?? []);
      setNewImages([]);
    }
  }, [state, product?.images]);

  useEffect(() => () => newImages.forEach((n) => URL.revokeObjectURL(n.preview)), [newImages]);

  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function addFiles(list: FileList | null) {
    if (!list) return;
    setProcessing(true);
    setUploadError(null);
    try {
      const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
      const added = await Promise.all(
        files.map(async (original) => {
          const file = await shrinkImage(original);
          return { file, preview: URL.createObjectURL(file) };
        }),
      );
      setNewImages((prev) => [...prev, ...added]);
    } catch {
      setUploadError("Não foi possível ler uma das fotos. Tente outro arquivo.");
    } finally {
      setProcessing(false);
    }
  }

  const pendingBytes = newImages.reduce((s, n) => s + n.file.size, 0);
  const tooBig = pendingBytes > MAX_REQUEST_BYTES;

  function move<T>(arr: T[], from: number, to: number) {
    const copy = [...arr];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    return copy;
  }

  function handleSubmit(formData: FormData) {
    formData.delete("newImages");
    for (const n of newImages) formData.append("newImages", n.file);
    formData.set("imageOrder", JSON.stringify(images.map((i) => i.id)));
    return action(formData);
  }

  const totalImages = images.length + newImages.length;

  return (
    <form ref={formRef} action={handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="space-y-6">
        <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
          <h2 className="mb-5 font-display text-xl font-semibold">Informações</h2>
          <div className="grid gap-4">
            <label className="field">
              <span className="label">Nome do bichinho</span>
              <input
                className="input"
                name="name"
                required
                value={name}
                placeholder="Ex.: Preguiça Caramelo"
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
              />
            </label>
            <label className="field">
              <span className="label">Endereço na loja</span>
              <div className="flex items-center rounded-2xl border-2 border-plum/15 bg-paper pl-4 focus-within:border-lilac-500">
                <span className="text-sm text-plum-soft">/produto/</span>
                <input
                  className="w-full bg-transparent py-3 pr-4 outline-none"
                  name="slug"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                />
              </div>
            </label>
            <label className="field">
              <span className="label">Descrição</span>
              <textarea
                className="input min-h-40"
                name="description"
                required
                defaultValue={product?.description}
                placeholder="Conte a personalidade dele, cores, cuidados, pra quem é ideal…"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field">
                <span className="label">Tamanho</span>
                <input className="input" name="size" defaultValue={product?.size ?? ""} placeholder="Ex.: 35 cm de altura" />
              </label>
              <label className="field">
                <span className="label">Materiais</span>
                <input className="input" name="materials" defaultValue={product?.materials ?? ""} placeholder="Ex.: fio de chenille, olhos com trava" />
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Fotos</h2>
            <span className="text-sm text-plum-soft">A primeira é a capa · arraste com as setas</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((img, i) => (
              <Thumb
                key={img.id}
                src={img.url}
                cover={i === 0}
                onLeft={i > 0 ? () => setImages((a) => move(a, i, i - 1)) : undefined}
                onRight={i < images.length - 1 ? () => setImages((a) => move(a, i, i + 1)) : undefined}
                onRemove={() => setImages((a) => a.filter((x) => x.id !== img.id))}
              />
            ))}
            {newImages.map((n, i) => (
              <Thumb
                key={n.preview}
                src={n.preview}
                cover={images.length === 0 && i === 0}
                isNew
                onLeft={i > 0 ? () => setNewImages((a) => move(a, i, i - 1)) : undefined}
                onRight={i < newImages.length - 1 ? () => setNewImages((a) => move(a, i, i + 1)) : undefined}
                onRemove={() => setNewImages((a) => a.filter((x) => x.preview !== n.preview))}
              />
            ))}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addFiles(e.dataTransfer.files);
              }}
              className="knit grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-plum/30 bg-lilac-50 text-center text-sm font-bold text-plum-soft transition-colors hover:border-lilac-500 hover:bg-lilac-100"
            >
              <span>
                <span className="block text-3xl">＋</span>
                Adicionar fotos
                <span className="block text-xs font-normal">ou arraste aqui</span>
              </span>
            </button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          {processing && <p className="hint mt-3">Preparando as fotos…</p>}
          {uploadError && <p className="mt-3 text-sm font-bold text-rose-700">{uploadError}</p>}
          {tooBig && (
            <p className="mt-3 text-sm font-bold text-rose-700">
              As fotos novas somam {(pendingBytes / 1024 / 1024).toFixed(1)} MB — salve com menos fotos por vez (limite de 4 MB por envio).
            </p>
          )}
          {totalImages === 0 && <p className="hint mt-3">Produtos publicados precisam de pelo menos uma foto. As fotos são otimizadas automaticamente.</p>}
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
          <h2 className="mb-5 font-display text-xl font-semibold">Publicação</h2>
          <div className="grid gap-4">
            <label className="field">
              <span className="label">Status</span>
              <select className="input" name="status" defaultValue={product?.status ?? "DRAFT"}>
                <option value="DRAFT">Rascunho (não aparece na loja)</option>
                <option value="PUBLISHED">Publicado</option>
                <option value="ARCHIVED">Arquivado</option>
              </select>
            </label>
            <label className="field">
              <span className="label">Categoria</span>
              <select className="input" name="categoryId" defaultValue={product?.categoryId ?? ""}>
                <option value="">Sem categoria</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <Toggle name="featured" defaultChecked={product?.featured} label="Destacar na página inicial" />
          </div>
        </section>

        <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
          <h2 className="mb-5 font-display text-xl font-semibold">Preço</h2>
          <div className="grid grid-cols-2 gap-4">
            <label className="field">
              <span className="label">Preço (R$)</span>
              <input className="input" name="price" required inputMode="decimal" defaultValue={centsToInput(product?.priceCents)} placeholder="149,90" />
            </label>
            <label className="field">
              <span className="label">Preço “de” (R$)</span>
              <input className="input" name="compareAt" inputMode="decimal" defaultValue={centsToInput(product?.compareAtCents)} placeholder="opcional" />
            </label>
          </div>
          <p className="hint mt-2">Preencha o preço “de” para mostrar a peça em promoção.</p>
        </section>

        <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
          <h2 className="mb-5 font-display text-xl font-semibold">Estoque e produção</h2>
          <div className="grid gap-4">
            <Toggle
              name="madeToOrder"
              checked={madeToOrder}
              onChange={setMadeToOrder}
              label="Sob encomenda"
              hint="Produzido depois da compra, sem limite de estoque."
            />
            {madeToOrder ? (
              <label className="field">
                <span className="label">Prazo de produção (dias úteis)</span>
                <input className="input" type="number" min={0} max={120} name="productionDays" defaultValue={product?.productionDays ?? 10} />
                <input type="hidden" name="stock" value={product?.stock ?? 0} />
              </label>
            ) : (
              <label className="field">
                <span className="label">Quantidade em estoque</span>
                <input className="input" type="number" min={0} name="stock" defaultValue={product?.stock ?? 1} />
                <input type="hidden" name="productionDays" value={product?.productionDays ?? 0} />
              </label>
            )}
          </div>
        </section>

        <FormMessage state={state} />
        <SubmitButton className="btn btn-dark w-full text-lg" pendingText="Salvando…" disabled={processing || tooBig}>
          {product ? "Salvar alterações" : "Criar produto"}
        </SubmitButton>
      </div>
    </form>
  );
}

function Thumb({
  src,
  cover,
  isNew,
  onLeft,
  onRight,
  onRemove,
}: {
  src: string;
  cover: boolean;
  isNew?: boolean;
  onLeft?: () => void;
  onRight?: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="group relative aspect-square overflow-hidden rounded-2xl border-2 border-plum/15 bg-paper">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="size-full object-cover" />
      <div className="absolute top-2 left-2 flex gap-1">
        {cover && <span className="chip bg-plum text-cream">Capa</span>}
        {isNew && <span className="chip bg-lilac-300">Nova</span>}
      </div>
      <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
        <div className="flex gap-1">
          <IconBtn onClick={onLeft} label="Mover para a esquerda">←</IconBtn>
          <IconBtn onClick={onRight} label="Mover para a direita">→</IconBtn>
        </div>
        <IconBtn onClick={onRemove} label="Remover foto" danger>
          ✕
        </IconBtn>
      </div>
    </div>
  );
}

function IconBtn({ onClick, label, children, danger }: { onClick?: () => void; label: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={label}
      className={`grid size-8 place-items-center rounded-full border-2 border-plum text-sm font-black disabled:opacity-30 ${
        danger ? "bg-rose-200" : "bg-white"
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({
  name,
  label,
  hint,
  defaultChecked,
  checked,
  onChange,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        name={name}
        className="peer sr-only"
        defaultChecked={checked === undefined ? defaultChecked : undefined}
        checked={checked}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
      />
      <span className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-2 border-plum bg-paper transition-colors peer-checked:bg-sage-400 peer-focus-visible:ring-4 peer-focus-visible:ring-lilac-200 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:border-2 after:border-plum after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
      <span>
        <span className="block font-bold">{label}</span>
        {hint && <span className="hint">{hint}</span>}
      </span>
    </label>
  );
}
