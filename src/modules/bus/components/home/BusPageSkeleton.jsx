// Skeleton for /bus: mirrors the real page layout so content doesn't jump
// when it arrives. Pure markup (no client JS) so it paints immediately.

function Bone({ className = "" }) {
  return <div className={`animate-pulse rounded-md bg-[#e9edf3] ${className}`} />;
}

function Container({ children, className = "" }) {
  return <div className={`mx-auto w-full max-w-[1233px] px-4 ${className}`}>{children}</div>;
}

function SectionHeader({ wide = false }) {
  return (
    <div className="flex flex-col gap-2">
      <Bone className="h-3 w-32" />
      <Bone className={`h-8 ${wide ? "w-80 max-w-full" : "w-64 max-w-full"}`} />
      <Bone className="h-4 w-[28rem] max-w-full" />
    </div>
  );
}

export default function BusPageSkeleton() {
  return (
    <div role="status" aria-label="Loading bus page" className="pb-16">
      <span className="sr-only">Loading…</span>

      {/* Hero banner */}
      <div className="h-[220px] w-full animate-pulse bg-[#e2e8f0] min-[700px]:h-[450px] min-[1000px]:h-[40vh]" />

      {/* Search card */}
      <div className="relative z-10 mx-auto -mt-[148px] w-[94%] pb-6 min-[700px]:-mt-[170px] md:w-[92%] min-[1000px]:-mt-[17.6vh] lg:w-[94%] xl:-mt-[15.6vh] xl:w-[82%] 2xl:-mt-[13.6vh]">
        <div className="w-full rounded-2xl border border-gray-200 bg-[#f8f8f8] px-3.5 pt-4 pb-4 shadow-[0_12px_40px_rgba(15,23,42,0.18)] sm:p-5 md:p-6 lg:p-7 xl:p-8">
          <div className="-mt-12 mb-4 flex justify-center gap-3 pb-2 sm:-mt-14 sm:gap-4 md:-mt-19 md:mb-5 md:gap-10 md:pb-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="size-14 rounded-xl bg-[var(--theme-white)] p-2 shadow-md sm:size-16 md:size-17">
                <Bone className="size-full rounded-lg" />
              </div>
            ))}
          </div>

          <div className="flex gap-4">
            <Bone className="h-5 w-32" />
            <Bone className="h-5 w-24" />
            <Bone className="h-5 w-28" />
          </div>

          <div className="grid grid-cols-1 items-center gap-3 py-[13px] min-[1000px]:grid-cols-[minmax(0,1fr)_36px_minmax(0,1fr)_minmax(235px,1fr)_auto] min-[1000px]:gap-2 xl:gap-4">
            <Bone className="h-[65px] rounded-xl" />
            <Bone className="mx-auto size-9 rounded-full" />
            <Bone className="h-[65px] rounded-xl" />
            <Bone className="h-[65px] rounded-xl" />
            <Bone className="h-13 rounded-xl min-[1000px]:h-20 min-[1000px]:w-37.5 min-[1205px]:w-42.5 min-[1400px]:h-18.75 min-[1400px]:w-47.5 sm:h-16.25" />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#f1f5f9] pt-4">
            <Bone className="h-4 w-28" />
            {[0, 1, 2, 3].map((i) => (
              <Bone key={i} className="h-6 w-24 rounded-lg" />
            ))}
          </div>
        </div>
      </div>

      {/* Trust bar */}
      <Container className="mt-5">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-[#eef1f5] shadow-[0_8px_15px_rgba(0,0,0,0.08)] sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-3 bg-[var(--theme-white)] px-3.5 py-6">
              <Bone className="size-6 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Bone className="h-3.5 w-3/4" />
                <Bone className="h-3 w-full" />
                <Bone className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </Container>

      {/* Offers */}
      <Container className="mt-6">
        <div className="flex flex-col gap-6 rounded-[14px] bg-[rgba(226,145,16,0.18)] px-4 py-[18px]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-1">
              <Bone className="h-8 w-40" />
              <Bone className="h-5 w-80 max-w-full" />
            </div>
            <Bone className="h-8 w-80 max-w-full rounded-full" />
          </div>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }, (_, index) => (
              <Bone key={index} className="h-[198px] min-w-[260px] flex-1 rounded-2xl" />
            ))}
          </div>
        </div>
      </Container>

      {/* Trending destinations */}
      <Container className="mt-6">
        <SectionHeader wide />
        <div className="mt-6 flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <Bone key={i} className="h-8 w-28 shrink-0 rounded-full" />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`overflow-hidden rounded-3xl border border-[#f1f5f9] bg-[var(--theme-white)] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1)] ${
                i === 2 ? "hidden lg:block" : i === 1 ? "hidden md:block" : ""
              }`}
            >
              <Bone className="h-[256px] rounded-none" />
              <div className="flex flex-col gap-2 p-6">
                <div className="flex justify-between">
                  <Bone className="h-3 w-24" />
                  <Bone className="h-3 w-28" />
                </div>
                <Bone className="h-6 w-3/4" />
                <Bone className="h-3 w-full" />
                <Bone className="h-3 w-5/6" />
                <div className="mt-3 flex justify-between border-t border-[#f1f5f9] pt-4">
                  <Bone className="h-3 w-28" />
                  <Bone className="h-3 w-20" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>

      {/* What's new */}
      <Container className="mt-10">
        <SectionHeader />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Bone key={i} className="h-[190px] rounded-2xl" />
          ))}
        </div>
      </Container>

      {/* Cabin classes */}
      <Container className="mt-12">
        <SectionHeader />
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-3 rounded-2xl border border-[#e2e8f0] bg-[var(--theme-white)] p-[25px]">
              <Bone className="size-12 rounded-xl" />
              <Bone className="h-5 w-1/2" />
              <Bone className="h-3 w-2/3" />
              {[0, 1, 2, 3].map((j) => (
                <Bone key={j} className="h-3 w-4/5" />
              ))}
              <div className="mt-3 flex justify-between border-t border-[#f1f5f9] pt-4">
                <Bone className="h-3 w-20" />
                <Bone className="h-5 w-24" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
