import { Bone } from "@/components/skeletons";

export default function Loading() {
  return (
    <div role="status" aria-label="Carregando">
      <Bone className="h-10 w-64" />
      <Bone className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} className="h-32 rounded-3xl" />
        ))}
      </div>
      <Bone className="mt-6 h-80 rounded-3xl" />
    </div>
  );
}
