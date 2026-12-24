import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import { DialogHost } from "@/components/ui/dialog";
import { FormValidation } from "@/components/ui/form-validation";

// Títulos: fonte arredondada, no mesmo espírito das letras "bolhinha" da logo
const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: {
    default: "Amigurino — amigurumis feitos à mão",
    template: "%s · Amigurino",
  },
  description:
    "Amigurumis de crochê feitos à mão, ponto a ponto. Bichinhos únicos, macios e cheios de personalidade.",
  openGraph: {
    siteName: "Amigurino",
    locale: "pt_BR",
    type: "website",
    images: ["/brand/logo-escura.png"],
  },
  // ícones: src/app/icon.png e src/app/apple-icon.png (gerados a partir do "A" da logo)
};

export const viewport: Viewport = {
  themeColor: "#fffaf3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // permite usar a área segura do iPhone (barra inferior)
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="min-h-dvh">
        {children}
        <DialogHost />
        <FormValidation />
      </body>
    </html>
  );
}
