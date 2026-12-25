import { AuthCharacters } from "./auth-characters";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-0 px-4 pt-8 sm:px-6 md:grid-cols-2 md:pt-12">
      {/* computador: os bichinhos ocupam o painel da esquerda */}
      <div className="relative hidden flex-col overflow-hidden rounded-l-[2.5rem] border-2 border-r-0 border-plum bg-lilac-100 md:flex">
        <div className="relative z-10 p-10 pb-0">
          <span className="eyebrow">Ateliê Amigurino</span>
          <p className="mt-3 font-display text-3xl leading-tight font-medium text-plum">
            Cada ponto,
            <br />
            <em className="font-semibold">um abraço.</em>
          </p>
        </div>
        <AuthCharacters className="mt-auto block h-auto w-full" />
      </div>
      <div className="card rounded-[2.5rem] p-6 sm:p-8 md:rounded-l-none md:p-12">
        {/* celular: versão compacta no topo do cartão */}
        <div className="-mx-6 -mt-6 mb-4 overflow-hidden rounded-t-[2.4rem] border-b-2 border-plum/10 bg-lilac-100 px-6 pt-4 sm:-mx-8 sm:-mt-8 md:hidden">
          <AuthCharacters className="mx-auto block h-36 w-full" />
        </div>
        <h1 className="font-display text-4xl font-medium tracking-tight">{title}</h1>
        <p className="mt-2 mb-8 text-plum-soft">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
