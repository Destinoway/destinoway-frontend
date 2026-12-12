import { Bone, BusFiltersSkeleton, BusResultsSkeleton } from "@/modules/bus/components/results/BusResultsSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--theme-website-background)] pb-16">
      <div className="sticky top-0 z-40 bg-[var(--theme-search-bar-background)] px-3 pt-[31px] pb-8 sm:px-4">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-2 rounded-md bg-[var(--theme-white)] p-2 md:grid-cols-3 lg:grid-cols-[1fr_48px_1fr_1fr_188px] lg:px-7">
          <Bone className="h-[51px]" />
          <Bone className="mx-auto hidden size-9 rounded-full lg:block" />
          <Bone className="h-[51px]" />
          <Bone className="h-[51px]" />
          <Bone className="h-[46px] rounded-full" />
        </div>
      </div>
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-3 px-3 sm:px-4 lg:grid-cols-[295px_minmax(0,1fr)]">
        <BusFiltersSkeleton />
        <div className="flex flex-col gap-3">
          <Bone className="h-12 bg-[var(--theme-white)]" />
          <BusResultsSkeleton />
        </div>
      </div>
    </div>
  );
}
