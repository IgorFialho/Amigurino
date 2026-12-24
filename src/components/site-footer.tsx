import Link from "next/link";
import { getSettings, whatsappLink } from "@/lib/settings";
import { Logo, Wave } from "./brand";

export async function SiteFooter() {
  const s = await getSettings();
  const wa = whatsappLink(s, "Oi! Vim pelo site da Amigurino 🧶");
  const insta = s.instagram.replace(/^@/, "");

  return (
    <footer className="mt-16 text-cream md:mt-24">
      <Wave fill="var(--color-plum)" />
      <div className="bg-plum">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 pt-10 pb-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] md:gap-12">
          <div className="col-span-2 space-y-4 md:col-span-1">
            <Logo onDark withTagline className="h-20 md:h-24" />
            <p className="max-w-sm text-lilac-100/80">{s.tagline}</p>
          </div>
          <div>
            <h3 className="eyebrow mb-4 text-lilac-300">Loja</h3>
            <ul className="space-y-2 font-semibold">
              <li><Link className="hover:text-lilac-300" href="/loja">Todos os bichinhos</Link></li>
              <li><Link className="hover:text-lilac-300" href="/loja?filtro=pronta-entrega">Pronta entrega</Link></li>
              <li><Link className="hover:text-lilac-300" href="/loja?filtro=sob-encomenda">Sob encomenda</Link></li>
              <li><Link className="hover:text-lilac-300" href="/sobre">Quem faz</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="eyebrow mb-4 text-lilac-300">Conversa</h3>
            <ul className="space-y-2 font-semibold">
              {wa && <li><a className="hover:text-lilac-300" href={wa} target="_blank" rel="noreferrer">WhatsApp</a></li>}
              {insta && <li><a className="hover:text-lilac-300" href={`https://instagram.com/${insta}`} target="_blank" rel="noreferrer">Instagram @{insta}</a></li>}
              {s.contactEmail && <li><a className="hover:text-lilac-300" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></li>}
              <li><Link className="hover:text-lilac-300" href="/conta">Meus pedidos</Link></li>
            </ul>
          </div>
        </div>
        <div className="pb-mobile-nav border-t border-cream/10">
          <p className="mx-auto max-w-7xl px-4 py-5 text-sm text-lilac-100/60 sm:px-6">
            © {new Date().getFullYear()} {s.storeName}. Feito à mão, ponto a ponto.
          </p>
        </div>
      </div>
    </footer>
  );
}
