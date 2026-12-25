import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pasta de build alternativa (só para testes locais em paralelo ao "npm run dev")
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  images: {
    // Serve as fotos em AVIF/WebP, bem mais leves que PNG/JPG
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Fotos enviadas pelo painel ficam no Cloudinary (que também redimensiona — ver lib/media.ts)
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  experimental: {
    // Mantém páginas já visitadas em memória por 30s: voltar/reabrir fica instantâneo.
    // (Ações como adicionar à sacola ou salvar no painel limpam esse cache na hora.)
    staleTimes: { dynamic: 30, static: 180 },
  },
  eslint: { ignoreDuringBuilds: true },
  // Esconde o botão "N" do Next.js no canto da tela durante o desenvolvimento.
  // (Erros de compilação continuam aparecendo normalmente.)
  devIndicators: false,
};

export default nextConfig;
