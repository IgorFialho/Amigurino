import { YarnBall } from "./brand";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-0 px-4 pt-12 sm:px-6 md:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-l-[2.5rem] border-2 border-r-0 border-plum bg-lilac-300 md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/preguica.png" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum/80 to-transparent p-8 pt-24">
          <p className="font-display text-3xl text-cream italic">“Cada ponto, um abraço.”</p>
        </div>
      </div>
      <div className="card rounded-[2.5rem] p-8 md:rounded-l-none md:p-12">
        <YarnBall className="size-12" />
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight">{title}</h1>
        <p className="mt-2 mb-8 text-plum-soft">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
