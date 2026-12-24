"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function MobileMenu({
  nav,
  loggedIn,
  isAdmin,
}: {
  nav: { href: string; label: string }[];
  loggedIn: boolean;
  isAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="grid size-12 place-items-center rounded-full border-2 border-plum bg-cream"
        aria-expanded={open}
        aria-label="Abrir menu"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
        </svg>
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full border-b-2 border-plum bg-cream px-4 pt-2 pb-6 shadow-xl">
          <nav className="flex flex-col" aria-label="Menu móvel">
            {[
              ...nav,
              { href: loggedIn ? "/conta" : "/entrar", label: loggedIn ? "Minha conta" : "Entrar / Criar conta" },
              ...(isAdmin ? [{ href: "/admin", label: "Painel administrativo" }] : []),
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="border-b border-dashed border-plum/20 py-4 font-display text-2xl italic"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
