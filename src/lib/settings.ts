import "server-only";
import { cache } from "react";
import { unstable_cache, revalidateTag } from "next/cache";
import { db } from "./db";

export const DEFAULT_SETTINGS = {
  storeName: "Amigurino",
  tagline: "Amigurumis feitos à mão, ponto a ponto, com carinho.",
  creatorName: "a criadora",
  aboutText:
    "Cada bichinho da Amigurino nasce de um novelo, de muita paciência e de um sorriso. Eu crio peças únicas em crochê, com fios macios e seguros, pensadas para virar companhia de verdade — de bebês a colecionadores.",
  whatsapp: "",
  instagram: "",
  contactEmail: "",
  shippingFlatCents: "2490",
  freeShippingMinCents: "25000",
  // frete calculado (Melhor Envio)
  originCep: "", // CEP de onde as peças saem
  // caixas: comprimento x largura x altura (cm) x peso com embalagem (kg)
  shippingBoxP: "16x12x10x0.3",
  shippingBoxM: "25x20x15x0.6",
  shippingBoxG: "35x30x25x1.2",
  shippingExtraDays: "2", // dias úteis até postar (somados ao prazo da transportadora)
  announcement: "Frete grátis acima de R$ 250 • Encomendas personalizadas pelo WhatsApp",
};

export type StoreSettings = typeof DEFAULT_SETTINGS;
export type SettingKey = keyof StoreSettings;

const SETTINGS_TAG = "settings";

// Cache entre requisições (invalidado ao salvar no painel) + dedupe dentro da mesma requisição
const loadSettings = unstable_cache(
  async (): Promise<StoreSettings> => {
    const rows = await db.setting.findMany();
    const result = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      if (row.key in result) result[row.key as SettingKey] = row.value;
    }
    return result;
  },
  ["store-settings"],
  { tags: [SETTINGS_TAG], revalidate: 3600 },
);

export const getSettings = cache(() => loadSettings());

export function invalidateSettings() {
  revalidateTag(SETTINGS_TAG);
}

export type BoxSize = "P" | "M" | "G";
export const BOX_SIZES: BoxSize[] = ["P", "M", "G"];
export type Box = { length: number; width: number; height: number; weight: number };

/** "25x20x15x0.6" → caixa; valores inválidos voltam para o padrão. */
export function parseBox(raw: string, fallback = "25x20x15x0.6"): Box {
  const parse = (v: string) => v.split(/x/i).map((n) => Number(n.replace(",", ".")));
  let [length, width, height, weight] = parse(raw);
  if (![length, width, height, weight].every((n) => Number.isFinite(n) && n > 0)) [length, width, height, weight] = parse(fallback);
  return { length, width, height, weight };
}

export function boxFor(size: string, settings: StoreSettings): Box {
  const key = size === "P" ? "shippingBoxP" : size === "G" ? "shippingBoxG" : "shippingBoxM";
  return parseBox(settings[key], DEFAULT_SETTINGS[key]);
}

export function shippingFor(subtotalCents: number, settings: StoreSettings) {
  const flat = Number(settings.shippingFlatCents) || 0;
  const freeMin = Number(settings.freeShippingMinCents) || 0;
  if (subtotalCents <= 0) return 0;
  if (freeMin > 0 && subtotalCents >= freeMin) return 0;
  return flat;
}

export function whatsappLink(settings: StoreSettings, text: string) {
  const phone = settings.whatsapp.replace(/\D/g, "");
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
