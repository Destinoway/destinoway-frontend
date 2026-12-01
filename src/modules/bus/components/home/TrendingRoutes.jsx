"use client";

import { ROUTE_BADGES } from "@/modules/bus/data/busHomeData";
import { fetchBusPopularRoutes } from "@/modules/bus/services/bus-popular-routes.service";
import { useBusSearchStore } from "@/modules/bus/store/busSearch.store";
import { busSearchHref } from "@/modules/bus/utils/busSearchHref";

import { useQuery } from "@tanstack/react-query";
import { Caveat } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState } from "react";

const caveat = Caveat({ subsets: ["latin"], weight: "700" });
const INITIAL_ROUTE_COUNT = 3;
const cardClass = "flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#f1f5f9] bg-[var(--theme-white)] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)]";
const cardImageHeight = "h-[220px] min-[400px]:h-[256px]";
const gridSpacing = "mt-2.5 gap-3 md:mt-6 md:grid-cols-2 lg:grid-cols-3 lg:px-[2.5px]";

function TrendingRouteCardsSkeleton() {
  return (
    <div role="status" className={`grid grid-cols-1 ${gridSpacing}`}>
      <span className="sr-only">Loading popular routes</span>
      {Array.from({ length: INITIAL_ROUTE_COUNT }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className={`${cardClass} ${index === 2 ? "hidden lg:flex" : index === 1 ? "hidden md:flex" : ""}`}
        >
          <div className={`${cardImageHeight} bg-[#e9edf3] motion-safe:animate-pulse`} />
          <div className="flex flex-col gap-3 p-5 md:p-6">
            <div className="flex h-7 items-center">
              <div className="h-5 w-2/3 rounded bg-[#e9edf3] motion-safe:animate-pulse" />
            </div>
            <div className="flex justify-between border-t border-[#f1f5f9] pt-4">
              <div className="h-4 w-28 rounded bg-[#e9edf3] motion-safe:animate-pulse" />
              <div className="h-4 w-20 rounded bg-[#e9edf3] motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function RouteCard({ route, onward, onBook }) {
  const title = `${route.from} to ${route.to}`;
  const { busesAvailable } = route;
  const availability = busesAvailable == null
    ? "Check availability"
    : busesAvailable === 0
      ? "No buses available"
      : `${busesAvailable} ${busesAvailable === 1 ? "bus" : "buses"} available`;

  return (
    <article className={`${cardClass} w-[calc(100%-12px)] shrink-0 snap-center md:w-auto`}>
      <Link
        href={busSearchHref({ from: route.from, to: route.to, date: onward })}
        onNavigate={() => onBook(route)}
        prefetch={false}
        aria-label={`View bus results for ${title}`}
        className="group flex flex-1 flex-col focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className={`${cardImageHeight} relative w-full overflow-hidden bg-[#f1f5f9]`}>
          {route.imageUrl && (
            <Image src={route.imageUrl} alt={title} fill unoptimized className="object-cover" />
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
          <h3 className="text-lg leading-7 font-bold text-[#1e293b] lg:text-xl">{title}</h3>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#f1f5f9] pt-4">
            <span className="text-xs leading-4 font-semibold text-[#047857]">
              {availability}
            </span>
            <span className="text-xs leading-4 font-bold tracking-[0.6px] text-[#0b3b2c] uppercase group-hover:text-[var(--theme-text-secondary)]">
              Book Now →
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export default function TrendingRoutes() {
  const onward = useBusSearchStore((state) => state.date);
  const query = useQuery({
    queryKey: ["bus-popular-routes", onward],
    queryFn: ({ signal }) => fetchBusPopularRoutes(onward, signal),
    enabled: Boolean(onward),
    staleTime: 60 * 1000,
  });

  return <TrendingRoutesSection key={onward} onward={onward} query={query} />;
}

function TrendingRoutesSection({ onward, query }) {
  const [active, setActive] = useState("all");
  const [slide, setSlide] = useState(0);
  const [showMore, setShowMore] = useState(false);
  const routeListId = useId();
  const trackRef = useRef(null);
  const setRoute = useBusSearchStore((s) => s.setRoute);

  const routes = query.data ?? [];
  const activeFilter = routes.find((route) => route._id === active);
  const cards = activeFilter
    ? [activeFilter]
    : routes.slice(0, showMore ? routes.length : INITIAL_ROUTE_COUNT);

  const selectFilter = (key) => {
    setActive(key);
    setSlide(0);
    setShowMore(false);
    trackRef.current?.scrollTo({ left: 0 });
  };

  const bookRoute = (route) => {
    setRoute({ from: route.from, to: route.to });
  };

  // Mobile carousel: work out which card is centred for the dots.
  const onTrackScroll = (e) => {
    const el = e.currentTarget;
    const card = el.firstElementChild;
    if (!card) return;
    const step = card.getBoundingClientRect().width + 12;
    setSlide(Math.min(cards.length - 1, Math.round(el.scrollLeft / step)));
  };

  const goTo = (i) => {
    const el = trackRef.current;
    const card = el?.children[i];
    if (card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  const pill = (isActive) =>
    `shrink-0 cursor-pointer rounded-full px-5 py-2 text-xs leading-4 font-bold whitespace-nowrap transition-colors ${
      isActive
        ? "bg-[var(--theme-primary)] text-[var(--theme-white)] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
        : "bg-[#f1f5f9] text-[#475569] hover:bg-[#ffedd5]"
    }`;

  return (
    <section className="mx-auto mt-6 w-full max-w-[1229px] px-2.5 font-roboto sm:px-4">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:pr-[22px]">
        <div className="flex flex-col gap-1.5 pt-0.5">
          <p className="hidden text-sm leading-5 font-extrabold tracking-[1.4px] text-[var(--theme-text-primary)] uppercase md:block">
            Top Selected Routes
          </p>
          <h2 className="flex flex-wrap items-baseline gap-x-1 text-3xl font-bold leading-none text-[var(--theme-text-primary)] sm:text-4xl lg:text-5xl">
            Trending{" "}
            <span className={`${caveat.className} text-[40px] leading-none text-[var(--theme-primary)] sm:text-5xl lg:text-[60px]`}>
              Destinations
            </span>
          </h2>
          <p className="max-w-[471px] pt-2 text-sm leading-5 text-[#64748b]">
            These destinations are trending because they offer authentic experiences, breathtaking highway views, and
            comfortable overnight sleeper coach rides.
          </p>
        </div>

        <ul className="hidden gap-3 md:flex">
          {ROUTE_BADGES.map((b) => (
            <li
              key={b.label}
              className="flex min-h-[63px] w-[114px] flex-col items-center justify-center rounded-2xl border border-[#f1f5f9] bg-[#f8fafc] px-2"
            >
              <Image src={b.icon} alt="" width={22} height={22} />
              <span className="pt-1 text-center text-[10px] leading-[15px] font-bold whitespace-nowrap text-[#334155]">
                {b.label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 -mr-2.5 flex items-center gap-2 overflow-x-auto py-2.5 pr-2.5 [scrollbar-width:none] sm:mr-0 sm:pr-0 md:mt-6 [&::-webkit-scrollbar]:hidden">
        <button type="button" aria-pressed={!activeFilter} onClick={() => selectFilter("all")} className={pill(!activeFilter)}>
          All Routes
        </button>
        {routes.map((r) => (
          <button
            key={r._id}
            type="button"
            aria-pressed={active === r._id}
            onClick={() => selectFilter(r._id)}
            className={pill(active === r._id)}
          >
            {r.from} → {r.to}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <TrendingRouteCardsSkeleton />
      ) : cards.length > 0 ? (
        <>
          <div
            id={routeListId}
            ref={trackRef}
            onScroll={onTrackScroll}
            className={`${gridSpacing} flex snap-x snap-mandatory overflow-x-auto pb-2 [scrollbar-width:none] md:grid md:overflow-visible md:pb-0 [&::-webkit-scrollbar]:hidden`}
          >
            {cards.map((route) => (
              <RouteCard key={route._id} route={route} onward={onward} onBook={bookRoute} />
            ))}
          </div>

          {cards.length > 1 && (
            <div className="mt-2 flex items-center justify-center gap-1 md:hidden" role="tablist" aria-label="Trending routes">
              {cards.map((route, i) => (
                <button
                  key={route._id}
                  type="button"
                  role="tab"
                  aria-selected={slide === i}
                  aria-label={`Show ${route.from} to ${route.to}`}
                  onClick={() => goTo(i)}
                  className={`cursor-pointer rounded-full transition-all ${
                    slide === i ? "size-3 bg-[var(--theme-primary)]" : "size-2.5 bg-[#d9d9d9]"
                  }`}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-6 py-12 text-center">
          <p role="status" className="text-sm text-[#64748b]">
            {query.isError
              ? "Popular routes are temporarily unavailable."
              : "No popular routes for the selected date."}
          </p>
          {query.isError && (
            <button type="button" onClick={() => query.refetch()} className={pill(false)}>
              Try Again
            </button>
          )}
        </div>
      )}
      {!activeFilter && routes.length > INITIAL_ROUTE_COUNT && (
        <div className="mt-[25px] flex justify-center">
          <button
            type="button"
            aria-expanded={showMore}
            aria-controls={routeListId}
            onClick={() => {
              setShowMore(!showMore);
              setSlide(0);
              trackRef.current?.scrollTo({ left: 0 });
            }}
            className="cursor-pointer rounded-[7px] bg-[var(--theme-primary)] px-5 py-2 text-xs font-bold leading-4 text-[var(--theme-white)] hover:bg-[var(--theme-hover)]"
          >
            {showMore ? "View Less" : "View More"}
          </button>
        </div>
      )}
    </section>
  );
}
