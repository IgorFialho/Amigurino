import Image from "next/image";
import Link from "next/link";
import { getCategories, getHomeProducts } from "@/lib/catalog";
import { getSettings, whatsappLink } from "@/lib/settings";
import { ProductCard } from "@/components/product-card";
import { Marquee, SpinningBadge, Wave, YarnBall } from "@/components/brand";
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
      <section className="relative overflow-hidden">
        <div className="knit absolute inset-0 -z-10 bg-lilac-100" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pt-20 md:pb-28">
          <div className="relative z-10">
            <span className="eyebrow rounded-full border-2 border-plum bg-cream px-4 py-2 text-plum">
              <span className="size-2 rounded-full bg-sage-500" /> Ateliê de crochê
            </span>
            <h1
              className="mt-6 font-display text-[clamp(2.9rem,7vw,5.6rem)] leading-[0.95] font-medium tracking-tight text-balance"
              style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
            >
              Bichinhos de crochê que viram <em className="squiggle font-semibold">família</em>.
            </h1>
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-plum-soft">{settings.tagline}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/loja" className="btn btn-dark text-lg">
                Conhecer a turma
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              {wa ? (
                <a href={wa} target="_blank" rel="noreferrer" className="btn btn-light text-lg">
                  Encomendar o meu
                </a>
              ) : (
                <Link href="/sobre" className="btn btn-light text-lg">
                  Quem faz
                </Link>
              )}
            </div>
            <dl className="mt-12 flex gap-8 text-sm">
              {[
                ["100%", "feito à mão"],
                ["fio", "antialérgico"],
                ["peças", "únicas"],
              ].map(([a, b]) => (
                <div key={b}>
                  <dt className="font-display text-3xl font-semibold italic">{a}</dt>
                  <dd className="font-bold text-plum-soft">{b}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-md md:max-w-none">
            <div className="absolute -top-6 -right-4 z-20 hidden md:block">
              <YarnBall className="size-20 animate-float" fill="var(--color-caramel-300)" />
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
            <SpinningBadge className="absolute -bottom-8 -left-4 size-32 md:-left-10 md:size-40">
              <YarnBall className="size-10 md:size-12" fill="var(--color-lilac-400)" />
            </SpinningBadge>
            <div className="absolute right-2 bottom-10 rotate-6 rounded-2xl border-2 border-plum bg-sage-200 px-4 py-2 font-display text-lg italic shadow-pop-sm md:-right-6">
              oi, eu sou a Preguiça! 🦥
            </div>
          </div>
        </div>
      </section>

      <div className="-rotate-1 border-y-2 border-plum bg-sage-300 text-plum">
        <Marquee items={["feito à mão", "ponto a ponto", "fio macio", "peças únicas", "abraço garantido", "presente com alma"]} />
      </div>

      {/* ---------- CATEGORIAS ---------- */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <div className="flex flex-wrap gap-3">
            <span className="mr-2 self-center font-display text-2xl italic">Procurando…</span>
            {categories.map((c, i) => (
              <Link
                key={c.id}
                href={`/loja?categoria=${c.slug}`}
                className={`rounded-full border-2 border-plum px-5 py-2.5 font-bold shadow-pop-sm transition-transform hover:-translate-y-0.5 ${
                  ["bg-lilac-200", "bg-sage-200", "bg-caramel-200"][i % 3]
                }`}
              >
                {c.name} <span className="text-plum-soft">· {c._count.products}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- DESTAQUES ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Os queridinhos</span>
            <h2 className="mt-2 font-display text-4xl font-medium tracking-tight md:text-5xl">
              Prontos pra <em className="font-semibold">abraçar</em>
            </h2>
          </div>
          <Link href="/loja" className="btn btn-light btn-sm">
            Ver todos
          </Link>
        </div>
        {showcase.length ? (
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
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
        <Wave fill="var(--color-sage-200)" />
        <div className="bg-sage-200">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <span className="eyebrow">Como funciona</span>
            <h2 className="mt-2 max-w-2xl font-display text-4xl font-medium tracking-tight md:text-5xl">
              Do novelo até a sua casa, sem pressa e com cuidado.
            </h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {[
                ["Escolha", "Pegue um bichinho de pronta entrega ou peça um sob encomenda nas cores que você quiser."],
                ["Ponto a ponto", "Cada peça é feita à mão com fio macio e olhos com trava de segurança. Leva o tempo que precisa."],
                ["Chega abraçável", "Embalado com carinho e enviado para todo o Brasil, com código de rastreio."],
              ].map(([title, text], i) => (
                <li key={title} className="card stitch relative p-7 text-plum">
                  <span className="grid size-12 place-items-center rounded-full border-2 border-plum bg-lilac-300 font-display text-2xl font-semibold italic">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-semibold">{title}</h3>
                  <p className="mt-2 leading-relaxed text-plum-soft">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <Wave fill="var(--color-sage-200)" flip />
      </section>

      {/* ---------- NOVIDADES ---------- */}
      {latest.length > 4 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <span className="eyebrow">Acabaram de sair da agulha</span>
          <h2 className="mt-2 mb-10 font-display text-4xl font-medium tracking-tight md:text-5xl">Novidades</h2>
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {latest.slice(0, 8).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* ---------- QUEM FAZ ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="grid items-center gap-10 rounded-[2.5rem] border-2 border-plum bg-caramel-100 p-6 md:grid-cols-[0.8fr_1.2fr] md:p-12">
          <div className="relative mx-auto w-full max-w-xs">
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
            <blockquote className="mt-3 font-display text-2xl leading-snug font-medium text-balance md:text-3xl">
              “{settings.aboutText}”
            </blockquote>
            <div className="mt-8 flex flex-wrap gap-3">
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
