"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  home: "M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5",
  shop: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM4 9c5-3 11-3 16 1M3 14c6-3 12-2 18 2M9 4c-3 5-3 11 2 17",
  about: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  bag: "M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8zM9 8V6.5a3 3 0 0 1 6 0V8",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6",
};

/** Barra de navegação fixa no rodapé — só no celular. */
export function BottomNav({ cartCount, loggedIn }: { cartCount: number; loggedIn: boolean }) {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Início", icon: ICONS.home, active: pathname === "/" },
    { href: "/loja", label: "Loja", icon: ICONS.shop, active: pathname.startsWith("/loja") || pathname.startsWith("/produto") },
    { href: "/carrinho", label: "Sacola", icon: ICONS.bag, active: pathname.startsWith("/carrinho") || pathname.startsWith("/checkout"), badge: cartCount },
    { href: "/sobre", label: "Quem faz", icon: ICONS.about, active: pathname.startsWith("/sobre") },
    {
      href: loggedIn ? "/conta" : "/entrar",
      label: loggedIn ? "Conta" : "Entrar",
      icon: ICONS.user,
      active: ["/conta", "/entrar", "/cadastrar", "/pedido"].some((p) => pathname.startsWith(p)),
    },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-plum bg-cream/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Navegação"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-extrabold"
              aria-current={item.active ? "page" : undefined}
            >
              <span
                className={`relative grid h-8 w-12 place-items-center rounded-full transition-colors ${
                  item.active ? "bg-lilac-300" : ""
                }`}
              >
                <svg viewBox="0 0 24 24" className="size-[1.35rem]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={item.icon} />
                </svg>
                {!!item.badge && (
                  <span className="absolute -top-1 right-0.5 grid min-w-5 place-items-center rounded-full border-2 border-cream bg-pink-400 px-1 text-[0.65rem] leading-4 font-black text-white">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className={item.active ? "text-plum" : "text-plum-soft"}>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
