import { Bone } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6" role="status" aria-label="Carregando produto">
      <Bone className="mb-6 h-4 w-64" />
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <Bone className="aspect-[4/5] rounded-[2.25rem]" />
        <div className="space-y-5 lg:pt-4">
          <Bone className="h-7 w-48 rounded-full" />
          <Bone className="h-16 w-4/5" />
          <Bone className="h-10 w-40" />
          <Bone className="h-14 w-full rounded-full" />
          <Bone className="h-28 w-full" />
          <div className="grid grid-cols-2 gap-3">
            <Bone className="h-16" />
            <Bone className="h-16" />
          </div>
        </div>
      </div>
    </div>
  );
}
