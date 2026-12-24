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
