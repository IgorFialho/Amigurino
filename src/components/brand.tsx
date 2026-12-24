import Image from "next/image";
import Link from "next/link";
import logoClara from "../../public/brand/logo-clara.png";
import logoClaraSimples from "../../public/brand/logo-clara-simples.png";
import logoEscura from "../../public/brand/logo-escura.png";
import logoEscuraSimples from "../../public/brand/logo-escura-simples.png";

/** Novelo desenhado — o símbolo da marca. */
export function YarnBall({
  className = "",
  fill = "var(--color-lilac-400)",
  stroke = "var(--color-plum)",
}: {
  className?: string;
  fill?: string;
  stroke?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M50 52c4 3 8 3 11 1" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="32" r="25" fill={fill} stroke={stroke} strokeWidth="3.5" />
      <g fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round">
        <path d="M11 25c10-6 30-6 41 4" />
        <path d="M9 36c14-8 34-6 45 4" />
        <path d="M18 50c8-10 22-14 34-10" />
        <path d="M27 8c-6 14-6 34 6 49" />
      </g>
    </svg>
  );
}

/**
 * Logo oficial da Amigurino.
 * - `onDark`: arquivo original (contorno branco) — para fundos escuros.
 * - padrão: mesma arte com contorno em ameixa — para fundos claros.
 * - `withTagline`: inclui "Handmade Amigurumi" (use em tamanhos maiores).
 */
export function Logo({
  className = "h-10 md:h-12",
  onDark = false,
  withTagline = false,
  priority = false,
}: {
  className?: string;
  onDark?: boolean;
  withTagline?: boolean;
  priority?: boolean;
}) {
  const src = onDark
    ? withTagline
      ? logoEscura
      : logoEscuraSimples
    : withTagline
      ? logoClara
      : logoClaraSimples;
  return (
    <Link
      href="/"
      className={`group inline-flex shrink-0 items-center gap-1.5 md:gap-2 ${className}`}
      aria-label="Amigurino — página inicial"
    >
      {/* Novelo ao lado da logo (gira ao passar o mouse) */}
      <YarnBall
        className={`aspect-square w-auto shrink-0 transition-transform duration-500 group-hover:rotate-[200deg] ${
          withTagline ? "h-[48%]" : "h-[82%]"
        }`}
        stroke={onDark ? "var(--color-cream)" : "var(--color-plum)"}
      />
      <Image
        src={src}
        alt="Amigurino"
        priority={priority}
        sizes="(min-width: 768px) 320px, 200px"
        // As faíscas da logo ficam acima das letras e "empurram" o texto para baixo.
        // Subimos 16% da altura para que o CENTRO DAS LETRAS fique no centro da barra
        // (letras: 162→218 de um recorte 134→219 no desenho original).
        className={`h-full w-auto ${withTagline ? "" : "-translate-y-[16%]"}`}
      />
    </Link>
  );
}

/** Selo circular girando, com texto em volta. */
export function SpinningBadge({
  text = "feito à mão • ponto a ponto • com carinho • ",
  className = "",
  children,
}: {
  text?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`relative grid place-items-center ${className}`}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full animate-spin-slow" aria-hidden="true">
        <defs>
          <path id="badge-circle" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
        </defs>
        <circle cx="100" cy="100" r="97" fill="var(--color-pink-200)" stroke="var(--color-plum)" strokeWidth="3" />
        <text fontSize="16" fontWeight="800" fill="var(--color-plum)" style={{ textTransform: "uppercase" }}>
          {/* textLength faz o texto ocupar exatamente a circunferência (2π·74 ≈ 465), sem sobrepor */}
          <textPath href="#badge-circle" textLength="462" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

export function Marquee({ items, className = "" }: { items: string[]; className?: string }) {
  const row = [...items, ...items];
  return (
    <div className={`overflow-hidden ${className}`}>
      <div className="flex w-max animate-marquee items-center gap-8 py-3 whitespace-nowrap">
        {[...row, ...row].map((item, i) => (
          <span key={i} className="flex items-center gap-8 font-display text-2xl italic md:text-3xl">
            {item}
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
              <path
                d="M12 2c1 4 3 6 7 7-4 1-6 3-7 7-1-4-3-6-7-7 4-1 6-3 7-7z"
                fill="currentColor"
                transform="translate(0 3)"
              />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Onda de transição entre seções. */
export function Wave({ className = "", fill = "currentColor", flip = false }: { className?: string; fill?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 1440 60"
      preserveAspectRatio="none"
      className={`block h-6 w-full md:h-10 ${flip ? "rotate-180" : ""} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M0 30 C 120 0, 240 60, 360 30 S 600 0, 720 30 960 60, 1080 30 1320 0, 1440 30 V60 H0 Z"
        fill={fill}
      />
    </svg>
  );
}
