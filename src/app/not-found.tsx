import Link from "next/link";
import { YarnBall } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="knit grid min-h-dvh place-items-center bg-lilac-100 px-4 text-center">
      <div>
        <YarnBall className="mx-auto size-24 animate-float" />
        <p className="mt-6 font-display text-8xl font-semibold italic">404</p>
        <h1 className="mt-2 font-display text-3xl">Esse ponto se desfez…</h1>
        <p className="mt-2 text-plum-soft">A página que você procura não existe (ou já foi adotada).</p>
        <Link href="/" className="btn btn-dark mt-8">
          Voltar pro início
        </Link>
      </div>
    </div>
  );
}
