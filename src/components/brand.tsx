import Link from "next/link";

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

export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2 ${className}`} aria-label="Amigurino — início">
      <YarnBall
        className="size-9 transition-transform duration-500 group-hover:rotate-[200deg]"
        stroke={light ? "var(--color-cream)" : "var(--color-plum)"}
      />
      <span
        className={`font-display text-[1.65rem] leading-none font-semibold tracking-tight italic ${
          light ? "text-cream" : "text-plum"
        }`}
        style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
      >
        amigurino
      </span>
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
        <circle cx="100" cy="100" r="97" fill="var(--color-caramel-200)" stroke="var(--color-plum)" strokeWidth="3" />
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
