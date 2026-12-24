import Link from "next/link";
import { getSettings, whatsappLink } from "@/lib/settings";
import { SpinningBadge, YarnBall } from "@/components/brand";

export const metadata = { title: "Quem faz" };

export default async function AboutPage() {
  const s = await getSettings();
  const wa = whatsappLink(s, "Oi! Queria conversar sobre uma encomenda 🧶");
  const insta = s.instagram.replace(/^@/, "");

  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <div className="grid items-center gap-14 md:grid-cols-2">
        <div className="relative">
          <div className="aspect-square -rotate-2 overflow-hidden rounded-[3rem] border-[3px] border-plum bg-lilac-300 shadow-pop-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/criadora.png" alt={`Foto de ${s.creatorName}`} className="size-full object-cover" />
          </div>
          <SpinningBadge text="desde o primeiro ponto • amigurino • " className="absolute -right-4 -bottom-10 size-36">
            <span className="text-3xl">🧶</span>
          </SpinningBadge>
        </div>
        <div>
          <span className="eyebrow">Quem faz</span>
          <h1
            className="mt-3 font-display text-5xl leading-[1.02] font-medium tracking-tight md:text-6xl"
            style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
          >
            Prazer, sou <em className="squiggle font-semibold">{s.creatorName}</em>.
          </h1>
          <p className="mt-6 text-lg leading-relaxed whitespace-pre-line text-plum-soft">{s.aboutText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/loja" className="btn btn-dark">
              Ver os bichinhos
            </Link>
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="btn btn-sage">
                Encomendar pelo WhatsApp
              </a>
            )}
            {insta && (
              <a href={`https://instagram.com/${insta}`} target="_blank" rel="noreferrer" className="btn btn-light">
                @{insta}
              </a>
            )}
          </div>
        </div>
      </div>

      <section className="mt-28 grid gap-6 md:grid-cols-3">
        {[
          ["Fios que abraçam", "Uso fios macios e antialérgicos, gostosos de apertar e seguros para os pequenos.", "bg-lilac-200"],
          ["Olhos com trava", "Olhinhos de segurança com trava e costuras reforçadas, pra aguentar muito carinho.", "bg-sage-200"],
          ["Do seu jeitinho", "Cores, tamanhos, roupinhas e até o nome bordado: a gente cria juntos.", "bg-caramel-200"],
        ].map(([title, text, bg]) => (
          <div key={title} className={`relative rounded-[2rem] border-2 border-plum p-7 ${bg}`}>
            <YarnBall className="size-10" fill="var(--color-cream)" />
            <h2 className="mt-4 font-display text-2xl font-semibold">{title}</h2>
            <p className="mt-2 leading-relaxed text-plum-soft">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
