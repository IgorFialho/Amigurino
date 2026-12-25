"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const ITEMS = [
  { href: "/admin", label: "Visão geral", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
  { href: "/admin/pedidos", label: "Pedidos", icon: "M6 3h12l2 5H4l2-5zM4 8h16v12H4zM9 12h6" },
  { href: "/admin/produtos", label: "Produtos", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM4 9c5-3 11-3 16 1M3 14c6-3 12-2 18 2M9 4c-3 5-3 11 2 17" },
  { href: "/admin/categorias", label: "Categorias", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { href: "/admin/clientes", label: "Clientes", icon: "M9 8a3 3 0 1 0 0-.01M3 20c.8-3.5 3.2-5 6-5s5.2 1.5 6 5M16 5a3 3 0 0 1 0 6M18 15c1.6.6 2.6 2.2 3 5" },
  { href: "/admin/custos", label: "Custos e preços", icon: "M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 6.5h6v3H9zM9 13h.01M12 13h.01M15 13h.01M9 16.5h.01M12 16.5h.01M15 16.5h.01" },
  { href: "/admin/configuracoes", label: "Configurações", icon: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 2.3L6 8.8 4 8.5 3 11.5l2 1v2l-2 1 1 3 2-.3 1.5 1.5L7 21l3 1 1-2h2l1 2 3-1-.5-2.3 1.5-1.5 2 .3 1-3-2-1z" },
];

const isActive = (href: string, pathname: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

function NavList({ pendingOrders, pathname, large = false }: { pendingOrders: number; pathname: string; large?: boolean }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Painel">
      {ITEMS.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-2xl px-4 font-bold transition-colors ${large ? "py-3.5 text-base" : "py-2.5 text-sm"} ${
              active ? "bg-lilac-300 text-plum" : "text-lilac-100/80 hover:bg-white/10 hover:text-cream"
            }`}
          >
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={item.icon} />
            </svg>
            {item.label}
            {item.href === "/admin/pedidos" && pendingOrders > 0 && (
              <span className="ml-auto rounded-full bg-pink-300 px-2 py-0.5 text-xs font-black text-plum">{pendingOrders}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Barra lateral do painel. No computador fica fixa à esquerda; no celular vira
 * um cabeçalho com botão de menu (hambúrguer) que abre a navegação por cima da página.
 */
export function AdminSidebar({ pendingOrders, brand, footer }: { pendingOrders: number; brand: React.ReactNode; footer: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // fecha ao trocar de página
  useEffect(() => setOpen(false), [pathname]);

  // Esc fecha e a página de trás não rola enquanto o menu está aberto
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onResize = () => window.matchMedia("(min-width: 1024px)").matches && setOpen(false);
    // Trava a rolagem no <html> (no <body> não funciona aqui: com overflow-x: clip ele vira um
    // "rolador" próprio, a página continua rolando e o cabeçalho fixo se solta).
    // Além disso, bloqueia o arrastar/rodinha fora do menu (iOS antigo ignora o overflow).
    const menu = document.getElementById("admin-menu");
    const blockScroll = (e: Event) => {
      const inMenu = menu?.contains(e.target as Node);
      if (!inMenu || (menu && menu.scrollHeight <= menu.clientHeight)) e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.addEventListener("touchmove", blockScroll, { passive: false });
    document.addEventListener("wheel", blockScroll, { passive: false });
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("touchmove", blockScroll);
      document.removeEventListener("wheel", blockScroll);
      html.style.overflow = prev;
    };
  }, [open]);

  return (
    <aside className="sticky top-0 z-40 bg-plum text-cream lg:flex lg:h-dvh lg:flex-col">
      <div className="relative z-10 flex h-14 items-center gap-3 bg-plum px-4 lg:h-auto lg:justify-between lg:px-5 lg:py-5">
        {brand}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="admin-menu"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          className={`relative grid size-11 shrink-0 place-items-center rounded-2xl border-2 transition-colors lg:hidden ${
            open ? "border-lilac-300 bg-lilac-300 text-plum" : "border-white/15 bg-white/5 text-cream active:bg-white/15"
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            {/* cada risco gira em torno do próprio centro e encontra os outros no meio do ícone (12,12) */}
            <path d="M4 7h16" style={{ transformOrigin: "12px 7px", transform: open ? "translateY(5px) rotate(45deg)" : "none", transition: "transform .2s" }} />
            <path d="M4 12h16" style={{ opacity: open ? 0 : 1, transition: "opacity .15s" }} />
            <path d="M4 17h16" style={{ transformOrigin: "12px 17px", transform: open ? "translateY(-5px) rotate(-45deg)" : "none", transition: "transform .2s" }} />
          </svg>
          {!open && pendingOrders > 0 && (
            <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full border-2 border-plum bg-pink-300 px-1 text-[0.65rem] font-black text-plum">
              {pendingOrders}
            </span>
          )}
        </button>
      </div>

      {/* computador */}
      <div className="hidden px-3 pb-3 lg:block lg:flex-1">
        <NavList pendingOrders={pendingOrders} pathname={pathname} />
      </div>
      <div className="hidden border-t border-white/10 p-5 lg:block">{footer}</div>

      {/* celular: fundo escurecido + menu que desce do cabeçalho */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 bg-plum/50 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <div
        id="admin-menu"
        inert={!open}
        className={`absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain rounded-b-[2rem] border-b-2 border-lilac-300/40 bg-plum px-3 pt-2 pb-5 shadow-2xl transition-[opacity,translate] duration-200 lg:hidden ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"
        }`}
      >
        <NavList pendingOrders={pendingOrders} pathname={pathname} large />
        <div className="mx-1 mt-4 border-t border-white/10 px-3 pt-4">{footer}</div>
      </div>
    </aside>
  );
}
