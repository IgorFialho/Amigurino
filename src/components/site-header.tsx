import Link from "next/link";
import { getSession } from "@/lib/auth";
import { cartCount } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { Logo } from "./brand";
import { BottomNav } from "./bottom-nav";

const NAV = [
  { href: "/loja", label: "Loja" },
  { href: "/loja?filtro=pronta-entrega", label: "Pronta entrega" },
  { href: "/sobre", label: "Quem faz" },
];

export async function SiteHeader() {
  const [user, count, settings] = await Promise.all([getSession(), cartCount(), getSettings()]);
  const announcement = settings.announcement.trim();

  return (
    <>
      {announcement && (
        <div className="overflow-hidden bg-plum py-2 text-xs font-bold tracking-wide whitespace-nowrap text-lilac-100 sm:text-sm">
          {/* celular: texto deslizando numa linha só · desktop: centralizado */}
          <div className="flex w-max animate-marquee gap-12 md:hidden" aria-hidden="true">
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i}>{announcement}</span>
            ))}
          </div>
          <p className="sr-only md:not-sr-only md:text-center">{announcement}</p>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b-2 border-plum bg-cream/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 md:h-[4.5rem]">
          <Logo priority />
          <nav className="ml-8 hidden items-center gap-1 md:flex" aria-label="Principal">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-2 text-[0.95rem] font-bold transition-colors hover:bg-lilac-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {user?.role === "ADMIN" && (
              <Link href="/admin" className="btn btn-mint btn-sm px-3 md:px-4">
                Painel
              </Link>
            )}
            <Link
              href={user ? "/conta" : "/entrar"}
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-bold transition-colors hover:bg-lilac-100 md:inline-flex"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
              </svg>
              {user ? user.name.split(" ")[0] : "Entrar"}
            </Link>
            <Link
              href="/carrinho"
              className="relative hidden size-12 place-items-center rounded-full border-2 border-plum bg-lilac-300 shadow-pop-sm transition-transform hover:-translate-y-0.5 md:grid"
              aria-label={`Sacola com ${count} ${count === 1 ? "item" : "itens"}`}
            >
              <svg viewBox="0 0 24 24" className="size-[1.35rem]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
              </svg>
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 grid min-w-6 place-items-center rounded-full border-2 border-plum bg-pink-300 px-1 text-xs font-black">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>
      <BottomNav cartCount={count} loggedIn={!!user} />
    </>
  );
}
