"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { discardUpload, getUploadSignature, saveProduct, type AdminState } from "@/actions/admin";
import { MAX_FEATURED, centsToInput } from "@/lib/format";
import { videoPoster, type MediaKind } from "@/lib/media";
import { FormMessage, SubmitButton } from "../submit-button";
import { NumberField } from "../ui/number-field";
import { Select } from "../ui/select";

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
  packageSize?: string;
  weightGrams?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  status: string;
  featured: boolean;
  materials: string | null;
  size: string | null;
  categoryId: string | null;
  images: { id: string; url: string; kind: string }[];
};

/** Arquivo novo: aparece na hora e sobe direto para o Cloudinary em segundo plano. */
type NewMedia = {
  key: string;
  preview: string;
  kind: MediaKind;
  progress: number;
  status: "uploading" | "done" | "error";
  url?: string;
  publicId?: string;
  error?: string;
};

const MAX_SIDE = 1600;
// Limites do plano gratuito do Cloudinary
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

type Signature = { url: string; apiKey: string; folder: string; timestamp: number; signature: string };

/** Envia um arquivo ao Cloudinary mostrando o progresso. */
function uploadToCloudinary(file: File, sig: Signature, onProgress: (p: number) => void) {
  return new Promise<{ secure_url: string; public_id: string; resource_type: string }>((resolve, reject) => {
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", sig.apiKey);
    body.append("timestamp", String(sig.timestamp));
    body.append("folder", sig.folder);
    body.append("signature", sig.signature);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", sig.url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let res: { error?: { message?: string } } & Record<string, string> = {};
      try {
        res = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && res.secure_url) resolve(res as never);
      else reject(new Error(res.error?.message || "Falha no envio."));
    };
    xhr.onerror = () => reject(new Error("Sem conexão com o servidor de fotos."));
    xhr.send(body);
  });
}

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

type Boxes = Record<"P" | "M" | "G", { length: number; width: number; height: number; weight: number }>;

export function ProductForm({ categories, product, boxes }: { categories: Category[]; product?: Product; boxes: Boxes }) {
  const [state, action] = useActionState<AdminState, FormData>(saveProduct, null);
  const [name, setName] = useState(product?.name ?? "");
  const [madeToOrder, setMadeToOrder] = useState(product?.madeToOrder ?? false);
  const [images, setImages] = useState(product?.images ?? []);
  const [newImages, setNewImages] = useState<NewMedia[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Mantém o estado das fotos sincronizado depois de salvar
  useEffect(() => {
    if (state?.success) {
      setImages(product?.images ?? []);
      setNewImages([]);
    }
  }, [state, product?.images]);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const patch = (key: string, p: Partial<NewMedia>) => setNewImages((a) => a.map((n) => (n.key === key ? { ...n, ...p } : n)));

  async function addFiles(list: FileList | null) {
    if (!list) return;
    setUploadError(null);
    const files = Array.from(list).filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
    if (!files.length) return setUploadError("Escolha fotos (JPG, PNG, WEBP…) ou vídeos (MP4, MOV…).");

    const sig = await getUploadSignature().catch(() => ({ error: "Não foi possível iniciar o envio. Tente de novo." }));
    if ("error" in sig) return setUploadError(sig.error);

    // Entra na lista na mesma ordem em que foi escolhido; o envio acontece em paralelo.
    const items: NewMedia[] = files.map((file) => ({
      key: `${Date.now()}-${Math.random()}`,
      preview: URL.createObjectURL(file),
      kind: file.type.startsWith("video/") ? "VIDEO" : "IMAGE",
      progress: 0,
      status: "uploading",
    }));
    setNewImages((prev) => [...prev, ...items]);

    await Promise.all(
      files.map(async (original, idx) => {
        const { key, kind } = items[idx];
        const file = kind === "IMAGE" ? await shrinkImage(original).catch(() => original) : original;
        const limit = kind === "VIDEO" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
        if (file.size > limit) return patch(key, { status: "error", error: `Arquivo maior que ${limit / 1024 / 1024} MB` });
        try {
          const res = await uploadToCloudinary(file, sig, (progress) => patch(key, { progress }));
          patch(key, { status: "done", progress: 100, url: res.secure_url, publicId: res.public_id });
        } catch (err) {
          patch(key, { status: "error", error: err instanceof Error ? err.message : "Falha no envio." });
        }
      }),
    );
  }

  function removeNew(n: NewMedia) {
    setNewImages((a) => a.filter((x) => x.key !== n.key));
    URL.revokeObjectURL(n.preview);
    if (n.url && n.publicId) discardUpload(n.url, n.publicId, n.kind).catch(() => {});
  }

  const uploading = newImages.some((n) => n.status === "uploading");
  const failed = newImages.filter((n) => n.status === "error").length;

  function move<T>(arr: T[], from: number, to: number) {
    const copy = [...arr];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    return copy;
  }

  function handleSubmit(formData: FormData) {
    const done = newImages.filter((n) => n.status === "done");
    formData.set("newMedia", JSON.stringify(done.map((n) => ({ url: n.url, publicId: n.publicId, kind: n.kind }))));
    formData.set("imageOrder", JSON.stringify(images.map((i) => i.id)));
    return action(formData);
  }

  const totalImages = images.length + newImages.length;
  // A capa da loja é a primeira FOTO (vídeos não viram capa)
  const coverKey =
    images.find((i) => i.kind !== "VIDEO")?.id ?? newImages.find((n) => n.kind === "IMAGE" && n.status !== "error")?.key;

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
                onChange={(e) => setName(e.target.value)}
              />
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
            <h2 className="font-display text-xl font-semibold">Fotos e vídeos</h2>
            <span className="text-sm text-plum-soft">A primeira foto é a capa · reordene com as setas</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((img, i) => (
              <Thumb
                key={img.id}
                src={img.url}
                kind={img.kind as MediaKind}
                cover={img.id === coverKey}
                onLeft={i > 0 ? () => setImages((a) => move(a, i, i - 1)) : undefined}
                onRight={i < images.length - 1 ? () => setImages((a) => move(a, i, i + 1)) : undefined}
                onRemove={() => setImages((a) => a.filter((x) => x.id !== img.id))}
              />
            ))}
            {newImages.map((n, i) => (
              <Thumb
                key={n.key}
                src={n.preview}
                kind={n.kind}
                local
                upload={n}
                cover={n.key === coverKey}
                isNew
                onLeft={i > 0 ? () => setNewImages((a) => move(a, i, i - 1)) : undefined}
                onRight={i < newImages.length - 1 ? () => setNewImages((a) => move(a, i, i + 1)) : undefined}
                onRemove={() => removeNew(n)}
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
                Fotos ou vídeos
                <span className="block text-xs font-normal">clique ou arraste aqui</span>
              </span>
            </button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          {uploading && <p className="hint mt-3">Enviando arquivos… você pode continuar preenchendo o formulário.</p>}
          {uploadError && <p className="mt-3 text-sm font-bold text-rose-700">{uploadError}</p>}
          {failed > 0 && (
            <p className="mt-3 text-sm font-bold text-rose-700">
              {failed === 1 ? "1 arquivo não foi enviado" : `${failed} arquivos não foram enviados`} — remova e tente de novo.
            </p>
          )}
          <p className="hint mt-3">
            {totalImages === 0 ? "Produtos publicados precisam de pelo menos uma foto. " : ""}
            Fotos até 10 MB e vídeos até 100 MB. Tudo é otimizado automaticamente.
          </p>
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
          <h2 className="mb-5 font-display text-xl font-semibold">Publicação</h2>
          <div className="grid gap-4">
            <div className="field">
              <span className="label">Status</span>
              <Select
                name="status"
                ariaLabel="Status"
                defaultValue={product?.status ?? "DRAFT"}
                options={[
                  { value: "DRAFT", label: "Rascunho", hint: "Não aparece na loja" },
                  { value: "PUBLISHED", label: "Publicado", hint: "Visível para todo mundo" },
                  { value: "ARCHIVED", label: "Arquivado", hint: "Fora da loja, guardado no painel" },
                ]}
              />
            </div>
            <div className="field">
              <span className="label">Categoria</span>
              <Select
                name="categoryId"
                ariaLabel="Categoria"
                defaultValue={product?.categoryId ?? ""}
                options={[{ value: "", label: "Sem categoria" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
              />
            </div>
            <Toggle
              name="featured"
              defaultChecked={product?.featured}
              label="Destacar na página inicial"
              hint={`Até ${MAX_FEATURED} produtos podem ficar em destaque ao mesmo tempo.`}
            />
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
                <NumberField name="productionDays" min={0} max={120} defaultValue={product?.productionDays ?? 10} ariaLabel="Prazo de produção em dias úteis" />
                <input type="hidden" name="stock" value={product?.stock ?? 0} />
              </label>
            ) : (
              <label className="field">
                <span className="label">Quantidade em estoque</span>
                <NumberField name="stock" min={0} defaultValue={product?.stock ?? 1} ariaLabel="Quantidade em estoque" />
                <input type="hidden" name="productionDays" value={product?.productionDays ?? 0} />
              </label>
            )}
          </div>
        </section>

        <ShippingMeasures product={product} boxes={boxes} />

        <FormMessage state={state} />
        <SubmitButton className="btn btn-dark w-full text-lg" pendingText="Salvando…" disabled={uploading}>
          {uploading ? "Aguarde o envio dos arquivos…" : product ? "Salvar alterações" : "Criar produto"}
        </SubmitButton>
      </div>
    </form>
  );
}

function Thumb({
  src,
  kind = "IMAGE",
  local,
  upload,
  cover,
  isNew,
  onLeft,
  onRight,
  onRemove,
}: {
  src: string;
  kind?: MediaKind;
  local?: boolean;
  upload?: NewMedia;
  cover: boolean;
  isNew?: boolean;
  onLeft?: () => void;
  onRight?: () => void;
  onRemove: () => void;
}) {
  const isVideo = kind === "VIDEO";
  return (
    <div
      className={`group relative aspect-square overflow-hidden rounded-2xl border-2 bg-paper ${
        upload?.status === "error" ? "border-rose-400" : "border-plum/15"
      }`}
    >
      {isVideo && local ? (
        <video src={src} muted playsInline preload="metadata" className="size-full object-cover" />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={isVideo ? videoPoster(src, 400) : src} alt="" className="size-full object-cover" />
      )}
      <div className="absolute top-2 left-2 flex flex-wrap gap-1">
        {cover && <span className="chip bg-plum text-cream">Capa</span>}
        {isVideo && <span className="chip bg-sky-300">▶ Vídeo</span>}
        {isNew && upload?.status === "done" && <span className="chip bg-lilac-300">Nova</span>}
      </div>
      {upload?.status === "uploading" && (
        <div className="absolute inset-0 grid place-items-center bg-plum/45 px-4 text-cream">
          <div className="w-full text-center text-sm font-bold">
            Enviando {upload.progress}%
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream/30">
              <div className="h-full rounded-full bg-mint-300 transition-[width]" style={{ width: `${upload.progress}%` }} />
            </div>
          </div>
        </div>
      )}
      {upload?.status === "error" && (
        <div className="absolute inset-x-2 top-10 rounded-xl bg-rose-100 px-2 py-1 text-center text-xs font-bold text-rose-700">
          {upload.error || "Falha no envio"}
        </div>
      )}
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
      <span className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-2 border-plum bg-paper transition-colors peer-checked:bg-mint-400 peer-focus-visible:ring-4 peer-focus-visible:ring-lilac-200 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:border-2 after:border-plum after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
      <span>
        <span className="block font-bold">{label}</span>
        {hint && <span className="hint">{hint}</span>}
      </span>
    </label>
  );
}

/* ===================== FRETE: PESO E MEDIDAS ===================== */

const brNum = (n: number, digits = 2) => n.toLocaleString("pt-BR", { maximumFractionDigits: digits });

/**
 * Peso e medidas da peça JÁ EMBALADA — base do cálculo do frete.
 * Atalhos P/M/G preenchem com as caixas padrão das Configurações.
 * Mostra o "peso cobrado": as transportadoras cobram pelo maior entre o peso real e o peso cúbico.
 */
function ShippingMeasures({ product, boxes }: { product?: Product; boxes: Boxes }) {
  const init = (n?: number | null) => (n != null ? String(n).replace(".", ",") : "");
  const [v, setV] = useState({
    weightGrams: init(product?.weightGrams),
    lengthCm: init(product?.lengthCm),
    widthCm: init(product?.widthCm),
    heightCm: init(product?.heightCm),
  });
  const num = (s: string) => Number(s.replace(",", "."));
  const [g, l, w, h] = [v.weightGrams, v.lengthCm, v.widthCm, v.heightCm].map(num);
  const complete = [g, l, w, h].every((n) => Number.isFinite(n) && n > 0);
  const realKg = g / 1000;
  const cubicKg = (l * w * h) / 6000;
  const chargedKg = Math.max(realKg, cubicKg);

  const applyBox = (size: "P" | "M" | "G") => {
    const b = boxes[size];
    setV({ weightGrams: String(Math.round(b.weight * 1000)), lengthCm: init(b.length), widthCm: init(b.width), heightCm: init(b.height) });
  };

  const field = (key: keyof typeof v, label: string, unit: string, placeholder: string) => (
    <label className="field">
      <span className="label">{label}</span>
      <span className="relative block">
        <input
          className="input pr-11 tabular-nums"
          name={key}
          inputMode="decimal"
          value={v[key]}
          onChange={(e) => setV((o) => ({ ...o, [key]: e.target.value.replace(/[^\d.,]/g, "") }))}
          placeholder={placeholder}
        />
        <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm font-bold text-plum-soft">{unit}</span>
      </span>
    </label>
  );

  return (
    <section className="rounded-3xl border-2 border-plum/10 bg-white p-6">
      <h2 className="mb-1 font-display text-xl font-semibold">Frete</h2>
      <p className="mb-4 text-sm text-plum-soft">
        Peso e medidas da peça <strong>já embalada</strong> (caixa montada, com papel de seda etc.). São usados para calcular o frete e{" "}
        <strong>obrigatórios para publicar</strong>.
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold">Preencher com uma caixa padrão:</span>
        {(["P", "M", "G"] as const).map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => applyBox(size)}
            className="rounded-full border-2 border-plum/15 bg-white px-3 py-1 text-xs font-bold transition-colors hover:border-plum/40"
            title={`${brNum(boxes[size].length)} × ${brNum(boxes[size].width)} × ${brNum(boxes[size].height)} cm · ${brNum(boxes[size].weight * 1000, 0)} g`}
          >
            Caixa {size}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {field("weightGrams", "Peso", "g", "350")}
        {field("lengthCm", "Comprimento", "cm", "25")}
        {field("widthCm", "Largura", "cm", "20")}
        {field("heightCm", "Altura", "cm", "15")}
      </div>

      {complete ? (
        <div className="mt-4 rounded-2xl bg-paper/70 p-4 text-sm">
          A transportadora cobra pelo maior entre o <strong>peso real ({brNum(realKg)} kg)</strong> e o{" "}
          <strong>peso cúbico ({brNum(cubicKg)} kg)</strong>, que vem do tamanho da caixa:{" "}
          <span className="font-black">cobrado como {brNum(chargedKg)} kg</span>.
          {cubicKg > realKg * 1.5 && (
            <span className="mt-1 block text-plum-soft">💡 A caixa pesa mais que a peça no preço do frete — uma caixa um pouco menor deixa o envio mais barato.</span>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-plum-soft">Sem as medidas, o frete usa a caixa M das Configurações e o produto não pode ser publicado.</p>
      )}
    </section>
  );
}
