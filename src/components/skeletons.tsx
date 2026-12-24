// Esqueletos exibidos instantaneamente enquanto a página carrega

export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-plum/[0.07] ${className}`} aria-hidden="true" />;
}

export function CardSkeleton() {
  return (
    <div className="rounded-[2rem] border-2 border-plum/10 bg-white p-2.5">
      <Bone className="aspect-[4/5] rounded-[1.5rem]" />
      <div className="space-y-2 px-2.5 pt-3.5 pb-2">
        <Bone className="h-3 w-1/3" />
        <Bone className="h-5 w-3/4" />
        <Bone className="h-5 w-1/3" />
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6" role="status" aria-label="Carregando">
      <Bone className="h-12 w-72" />
      <Bone className="mt-4 h-5 w-96 max-w-full" />
      <div className="mt-10">
        <GridSkeleton count={4} />
      </div>
    </div>
  );
}
