import { Bone, GridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6" role="status" aria-label="Carregando a loja">
      <Bone className="mb-10 h-56 rounded-[2.5rem] md:h-64" />
      <div className="mb-8 flex flex-wrap gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} className="h-10 w-28 rounded-full" />
        ))}
      </div>
      <GridSkeleton />
    </div>
  );
}
