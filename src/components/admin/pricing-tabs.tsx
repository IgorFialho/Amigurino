"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/custos", label: "Fichas das peças" },
  { href: "/admin/custos/insumos", label: "Insumos e taxas" },
];

export function PricingTabs() {
  const pathname = usePathname();
  return (
    <nav className="scroll-row mb-6 gap-2" aria-label="Custos e preços">
      {TABS.map((t) => {
        const active = t.href === "/admin/custos" ? !pathname.startsWith("/admin/custos/insumos") : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full border-2 px-4 py-2 text-sm font-bold transition-colors ${
              active ? "border-plum bg-lilac-300" : "border-plum/15 bg-white hover:border-plum/40"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
