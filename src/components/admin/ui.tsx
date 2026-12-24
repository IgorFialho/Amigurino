import Link from "next/link";

export function PageHeader({
  title,
  subtitle,
  action,
  back,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div>
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-sm font-bold text-plum-soft hover:text-plum">
            ← {back.label}
          </Link>
        )}
        <h1 className="font-display text-3xl font-medium tracking-tight md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-plum-soft">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border-2 border-plum/10 bg-white p-4 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-xl font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatusChip({ map, value }: { map: Record<string, { label: string; tone: string }>; value: string }) {
  const s = map[value];
  return <span className={`chip whitespace-nowrap ${s?.tone ?? "bg-paper"}`}>{s?.label ?? value}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border-2 border-dashed border-plum/15 p-8 text-center text-plum-soft">{children}</p>;
}
