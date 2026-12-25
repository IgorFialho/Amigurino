import Image from "next/image";
import Link from "next/link";
import { getCategories, getHomeProducts } from "@/lib/catalog";
import { getSettings, whatsappLink } from "@/lib/settings";
import { ProductCard } from "@/components/product-card";
import { Sparkle, SpinningBadge, Wave, YarnBall } from "@/components/brand";
import creatorPhoto from "../../../public/images/criadora.png";
import slothPhoto from "../../../public/images/preguica.png";

export default async function HomePage() {
  const [settings, { featured, latest }, categories] = await Promise.all([
    getSettings(),
    getHomeProducts(),
    getCategories(),
  ]);
  const showcase = featured.length ? featured : latest.slice(0, 4);
  const wa = whatsappLink(settings, "Oi! Queria encomendar um amigurumi personalizado 🧶");

  return (
    <>
      {/* ---------- HERO ---------- */}
      {/* fundo lilás na própria seção (no Safari a camada absoluta deixava 1px claro na borda) */}
      <section className="knit relative isolate overflow-hidden bg-lilac-100">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-8 pb-16 sm:px-6 md:grid-cols-[1.1fr_1fr] md:gap-12 md:pt-20 md:pb-28">
          <div className="relative z-10">
            <span className="eyebrow rounded-full border-2 border-plum bg-cream px-4 py-2 text-plum">
              <span className="size-2 rounded-full bg-mint-500" /> Ateliê de crochê
            </span>
            <h1
              className="mt-5 font-display text-[clamp(2.6rem,7vw,5.6rem)] leading-[0.95] font-medium tracking-tight text-balance"
            >
              Bichinhos de crochê que viram <em className="squiggle font-semibold">família</em>.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-plum-soft md:mt-8 md:text-lg">{settings.tagline}</p>
            <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap md:mt-9">
              <Link href="/loja" className="btn btn-dark px-4 text-base md:px-6 md:text-lg">
                Conhecer a turma
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              {wa ? (
                <a href={wa} target="_blank" rel="noreferrer" className="btn btn-light px-4 text-base md:px-6 md:text-lg">
                  Encomendar o meu
                </a>
              ) : (
                <Link href="/sobre" className="btn btn-light px-4 text-base md:px-6 md:text-lg">
                  Quem faz
                </Link>
              )}
            </div>
            <dl className="mt-8 flex gap-6 text-sm md:mt-12 md:gap-8">
              {[
                ["100%", "feito à mão"],
                ["fio", "antialérgico"],
                ["peças", "únicas"],
              ].map(([a, b]) => (
                <div key={b}>
                  <dt className="font-display text-2xl font-semibold italic md:text-3xl">{a}</dt>
                  <dd className="font-bold text-plum-soft">{b}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-[19rem] sm:max-w-md md:max-w-none">
            <div className="absolute -top-6 -right-4 z-20 hidden md:block">
              <YarnBall className="size-20 animate-float" fill="var(--color-pink-300)" />
            </div>
            <div className="relative aspect-square overflow-hidden rounded-blob border-[3px] border-plum bg-lilac-300 shadow-pop-lg">
              <Image
                src={creatorPhoto}
                alt={`${settings.creatorName} segurando uma preguiça de crochê`}
                className="size-full object-cover"
                sizes="(min-width: 768px) 560px, 90vw"
                placeholder="blur"
                priority
              />
            </div>
            <SpinningBadge className="absolute -bottom-6 -left-6 size-24 md:-bottom-8 md:-left-10 md:size-40">
              <YarnBall className="size-8 md:size-12" fill="var(--color-lilac-400)" />
            </SpinningBadge>
            <div className="absolute -right-4 bottom-6 rotate-6 rounded-2xl border-2 border-plum bg-mint-200 px-3 py-1.5 font-display text-sm whitespace-nowrap italic shadow-pop-sm md:-right-6 md:bottom-10 md:px-4 md:py-2 md:text-lg">
              oi, eu sou a Preguiça! 🦥
            </div>
          </div>
        </div>
      </section>

      <div className="border-y-2 border-plum bg-mint-300 text-plum">
        <p className="flex items-center justify-center gap-3 px-4 py-3 text-center font-display text-xl italic md:gap-5 md:text-3xl">
          <Sparkle className="size-4 shrink-0 md:size-5" />
          Feito à mão, ponto a ponto, com carinho em cada peça.
          <Sparkle className="size-4 shrink-0 md:size-5" />
        </p>
      </div>

      {/* ---------- CATEGORIAS ---------- */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl pt-14 md:px-6 md:pt-20">
          <span className="mb-3 block px-4 font-display text-2xl italic md:hidden">Procurando…</span>
          <div className="scroll-row gap-3 px-4 pt-1 pb-2 md:flex-wrap md:px-0">
            <span className="mr-2 hidden self-center font-display text-2xl italic md:inline">Procurando…</span>
            {categories.map((c, i) => (
              <Link
                key={c.id}
                href={`/loja?categoria=${c.slug}`}
                className={`rounded-full border-2 border-plum px-5 py-2.5 font-bold whitespace-nowrap shadow-pop-sm transition-transform hover:-translate-y-0.5 ${
                  ["bg-pink-200", "bg-sky-200", "bg-butter-200", "bg-lilac-200", "bg-mint-200"][i % 5]
                }`}
              >
                {c.name} <span className="text-plum-soft">· {c._count.products}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- DESTAQUES ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 md:pt-16">
        <div className="mb-6 flex items-end justify-between gap-4 md:mb-10">
          <div>
            <span className="eyebrow">Os queridinhos</span>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">
              Prontos pra <em className="font-semibold">abraçar</em>
            </h2>
          </div>
          <Link href="/loja" className="btn btn-light btn-sm shrink-0 whitespace-nowrap">
            Ver todos
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
        {showcase.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-4">
            {showcase.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} priority={i < 2} />
            ))}
          </div>
        ) : (
          <EmptyShowcase />
        )}
      </section>

      {/* ---------- COMO FUNCIONA ---------- */}
      <section className="mt-24">
        <Wave fill="var(--color-mint-200)" />
        <div className="bg-mint-200">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-16">
            <span className="eyebrow">Como funciona</span>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">
              Do novelo até a sua casa, sem pressa e com cuidado.
            </h2>
            <ol className="mt-8 grid gap-3 md:mt-12 md:grid-cols-3 md:gap-6">
              {[
                ["Escolha", "Pegue um bichinho de pronta entrega ou peça um sob encomenda nas cores que você quiser."],
                ["Ponto a ponto", "Cada peça é feita à mão com fio macio e olhos com trava de segurança. Leva o tempo que precisa."],
                ["Chega abraçável", "Embalado com carinho e enviado para todo o Brasil, com código de rastreio."],
              ].map(([title, text], i) => (
                <li key={title} className="card stitch relative flex gap-4 p-5 text-plum md:block md:p-7">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full border-2 border-plum font-display text-xl font-semibold md:size-12 md:text-2xl ${["bg-pink-300", "bg-sky-300", "bg-butter-300"][i]}`}>
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold md:mt-5 md:text-2xl">{title}</h3>
                    <p className="mt-1 text-[0.95rem] leading-relaxed text-plum-soft md:mt-2 md:text-base">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <Wave fill="var(--color-mint-200)" flip />
      </section>

      {/* ---------- NOVIDADES ---------- */}
      {latest.length > 4 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 md:pt-20">
          <span className="eyebrow">Acabaram de sair da agulha</span>
          <h2 className="mt-2 mb-6 md:mb-10 font-display text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">Novidades</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-4">
            {latest.slice(0, 8).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* ---------- QUEM FAZ ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 md:pt-24">
        <div className="grid items-center gap-8 rounded-[2rem] border-2 border-plum bg-pink-100 p-5 md:grid-cols-[0.8fr_1.2fr] md:gap-10 md:rounded-[2.5rem] md:p-12">
          <div className="relative mx-auto w-full max-w-[14rem] md:max-w-xs">
            <div className="aspect-[4/5] -rotate-3 overflow-hidden rounded-blob-2 border-[3px] border-plum bg-lilac-300">
              <Image
                src={slothPhoto}
                alt="Preguiça de crochê caramelo"
                className="size-full object-cover"
                sizes="320px"
                placeholder="blur"
              />
            </div>
          </div>
          <div>
            <span className="eyebrow">Quem faz</span>
            <blockquote className="mt-3 font-display text-xl leading-snug font-medium md:text-3xl md:text-balance">
              “{settings.aboutText}”
            </blockquote>
            <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap md:mt-8">
              <Link href="/sobre" className="btn btn-primary">
                Conhecer o ateliê
              </Link>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="btn btn-light">
                  Falar no WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function EmptyShowcase() {
  return (
    <div className="card stitch grid place-items-center gap-3 p-14 text-center">
      <YarnBall className="size-16" />
      <p className="font-display text-2xl italic">Os bichinhos estão sendo tricotados…</p>
      <p className="text-plum-soft">Volte em breve — novidades saindo da agulha!</p>
    </div>
  );
}
