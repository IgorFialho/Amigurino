"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Visão geral", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
  { href: "/admin/pedidos", label: "Pedidos", icon: "M6 3h12l2 5H4l2-5zM4 8h16v12H4zM9 12h6" },
  { href: "/admin/produtos", label: "Produtos", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM4 9c5-3 11-3 16 1M3 14c6-3 12-2 18 2M9 4c-3 5-3 11 2 17" },
  { href: "/admin/categorias", label: "Categorias", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { href: "/admin/clientes", label: "Clientes", icon: "M9 8a3 3 0 1 0 0-.01M3 20c.8-3.5 3.2-5 6-5s5.2 1.5 6 5M16 5a3 3 0 0 1 0 6M18 15c1.6.6 2.6 2.2 3 5" },
  { href: "/admin/custos", label: "Custos e preços", icon: "M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 6.5h6v3H9zM9 13h.01M12 13h.01M15 13h.01M9 16.5h.01M12 16.5h.01M15 16.5h.01" },
  { href: "/admin/configuracoes", label: "Configurações", icon: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 2.3L6 8.8 4 8.5 3 11.5l2 1v2l-2 1 1 3 2-.3 1.5 1.5L7 21l3 1 1-2h2l1 2 3-1-.5-2.3 1.5-1.5 2 .3 1-3-2-1z" },
];

export function AdminNav({ pendingOrders }: { pendingOrders: number }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Painel">
      {ITEMS.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-bold transition-colors ${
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
