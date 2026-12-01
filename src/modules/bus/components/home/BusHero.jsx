"use client";

import { POPULAR_ROUTES, TRIP_MODES } from "@/modules/bus/data/busHomeData";
import { useBusSearchStore } from "@/modules/bus/store/busSearch.store";
import { useBusStationSearch } from "@/modules/bus/hooks/useBusStationSearch";
import { HOME_TABS } from "@/modules/shared/config/homeTabs";
import Tabs from "@/modules/shared/home/components/hero_section/Tabs";
import styles from "@/modules/shared/home/components/styles/Hero.module.css";
import { App, DatePicker, Select } from "antd";
import dayjs from "dayjs";
import { busSearchHref } from "@/modules/bus/utils/busSearchHref";
import { getRecentBusSearchesSnapshot, parseRecentBusSearches, saveRecentBusSearch, subscribeToRecentBusSearches } from "@/modules/bus/utils/recentBusSearches";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

const IMG = "/images/bus";
const fieldLabel = "mb-2 block text-[14px] font-semibold text-[var(--theme-text-primary)] max-[777px]:mb-1.5 max-[777px]:text-[11px] max-[777px]:font-bold max-[777px]:tracking-[0.08em] max-[777px]:text-gray-500 max-[777px]:uppercase";
const fieldBox = "flex h-[65px] min-w-0 items-center gap-3 rounded border border-gray-300 bg-[var(--theme-white)] px-3 transition-colors focus-within:border-[var(--theme-primary)] max-[777px]:rounded-xl max-[777px]:border-gray-200";
const emptyRecentSearches = () => "[]";

const SERVICE_TABS = HOME_TABS.map((tab) =>
  tab.key === "hotel" ? { ...tab, href: "/" } : tab,
);

function CityField({ label, icon, iconSize, value, onChange, placeholder, type }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const showPopular = !search.trim();
  const popular = useBusStationSearch("", "popular", open && showPopular);
  const matches = useBusStationSearch(search, type, open && !showPopular);
  const stations = showPopular ? popular : matches;
  const options = (stations.data ?? []).map(({ name, alternateCity }) => ({
    label: name,
    value: name,
    alternateCity,
  }));
  const suggestions = [...new Map(options.map((option) => [option.value, option])).values()].slice(0, 5);

  return (
    <div className="min-w-0">
      <span className={fieldLabel}>{label}</span>
      <div
        className={fieldBox}
      >
        <Image src={icon} alt="" width={iconSize[0]} height={iconSize[1]} className="shrink-0" />
        <span className="flex min-w-0 flex-1 flex-col">
          <Select
            value={value || undefined}
            onChange={onChange}
            aria-label={label}
            showSearch={{ searchValue: search, onSearch: setSearch, filterOption: false }}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen);
              if (!nextOpen) setSearch("");
            }}
            placeholder={placeholder}
            listHeight={320}
            options={showPopular && suggestions.length ? [{ label: "Popular cities", options: suggestions }] : options}
            optionRender={({ data }) => (
              <div className="flex items-center gap-2.5 px-1 py-1">
                <Image src={`${IMG}/field-pin.svg`} alt="" width={13} height={16} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{data.label}</span>
                  {data.alternateCity && data.alternateCity.toLowerCase() !== data.label.toLowerCase() && (
                    <span className="block truncate text-xs text-gray-500">{data.alternateCity}</span>
                  )}
                </span>
              </div>
            )}
            loading={stations.isLoading}
            notFoundContent={stations.isLoading ? "Loading cities…" : stations.isError ? "Unable to load cities" : showPopular ? "No popular cities available" : search.trim().length < 2 ? "Type at least 2 characters" : "No matching cities"}
            variant="borderless"
            className="w-full font-jost! text-[24px]! font-bold! lg:text-[26px]! max-[777px]:text-[17px]! [&_.ant-select-selection-placeholder]:font-medium [&_input]:[font-family:inherit]"
          />
        </span>
      </div>
    </div>
  );
}

export default function BusHero() {
  const { message } = App.useApp();
  const router = useRouter();
  const { tripMode, from, to, date, setTripMode, setFrom, setTo, setDate, swap, setRoute } = useBusSearchStore();
  const recentSearches = parseRecentBusSearches(useSyncExternalStore(
    subscribeToRecentBusSearches,
    getRecentBusSearchesSnapshot,
    emptyRecentSearches,
  ));

  const selected = dayjs(date);
  const today = dayjs().startOf("day");
  const isToday = selected.isSame(today, "day");
  const isTomorrow = selected.isSame(today.add(1, "day"), "day");

  const handleSearch = () => {
    if (!from.trim() || !to.trim()) {
      message.warning({ content: "Please enter both From and To cities", key: "bus-search" });
      return;
    }
    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      message.warning({ content: "From and To cities can't be the same", key: "bus-search" });
      return;
    }
    saveRecentBusSearch({ from, to });
    router.push(busSearchHref({ from, to, date }));
  };

  const pill = (active) =>
    `flex h-5 w-[78px] items-center justify-center rounded-md text-[10px] leading-4 font-semibold transition-colors ${
      active ? "bg-[var(--theme-primary)] text-[var(--theme-white)]" : "border border-[#e2e8f0] text-[#acacac] hover:text-[#5a6588]"
    }`;

  return (
    <section id="bus-search" className="relative w-full scroll-mt-4 bg-[var(--theme-white)]">
      <div className={styles.heroBg}>
        <Image
          src={`${IMG}/hero-banner.png`}
          alt="Intercity bus on a highway at sunset"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[61%_50%] md:object-[50%_62%]"
        />
      </div>

      <div className="relative z-10 mx-auto w-[94%] pt-18 pb-6 min-[700px]:-mt-[170px] min-[700px]:pt-0 md:w-[92%] min-[1000px]:-mt-[17.6vh] lg:w-[94%] xl:-mt-[15.6vh] xl:w-[82%] 2xl:-mt-[13.6vh]">
        <div className="w-full rounded-2xl border border-gray-200 bg-[#f8f8f8] px-3.5 pt-4 pb-4 shadow-[0_12px_40px_rgba(15,23,42,0.18)] sm:p-5 md:p-6 lg:p-7 xl:p-8">
          <Tabs tabs={SERVICE_TABS} activeTab="bus" />

          <div
            role="radiogroup"
            aria-label="Trip type"
            className="flex items-center justify-between gap-x-4 gap-y-2 md:flex-wrap md:justify-start"
          >
            {TRIP_MODES.map((mode) => {
              const active = tripMode === mode.key;
              return (
                <button
                  key={mode.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTripMode(mode.key)}
                  className={`flex cursor-pointer items-center gap-1.5 tracking-[0.6px] whitespace-nowrap uppercase ${
                    active
                      ? "border-b-2 border-[var(--theme-primary)] pb-1.5 text-xs leading-4 font-bold text-[var(--theme-text-secondary)] md:text-sm"
                      : "pb-1 text-[10px] leading-4 font-semibold text-[#5a6588] hover:text-[var(--theme-text-primary)] md:text-xs"
                  }`}
                >
                  <Image src={mode.icon} alt="" width={mode.iconSize[0]} height={mode.iconSize[1]} />
                  {mode.label}
                  {mode.badge && (
                    <span className="ml-1 hidden rounded bg-[#fef3c7] px-1.5 py-0.5 text-[10px] leading-4 font-bold text-[#92400e] md:inline">
                      {mode.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 items-end gap-3 pt-4 md:items-center md:py-[13px] min-[1000px]:grid-cols-[minmax(0,1fr)_36px_minmax(0,1fr)_minmax(235px,1fr)_auto] min-[1000px]:items-end min-[1000px]:gap-2 xl:gap-4">
            <CityField
              label="From City"
              icon={`${IMG}/field-search.svg`}
              iconSize={[16.67, 16.67]}
              value={from}
              onChange={setFrom}
              placeholder="Select origin city"
              type="from"
            />

            <button
              type="button"
              onClick={swap}
              aria-label="Swap origin and destination"
              className="relative z-10 mx-auto -my-[18px] flex size-7 cursor-pointer items-center justify-center rounded-full border border-[#e2e8f0] bg-[var(--theme-white)] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] transition-transform hover:rotate-180 md:-my-5 md:size-9 min-[1000px]:mt-0 min-[1000px]:mb-[14px]"
            >
              <Image src={`${IMG}/swap.svg`} alt="" width={15.15} height={12.15} className="rotate-90 min-[1000px]:rotate-0" />
            </button>

            <CityField
              label="To Destination"
              icon={`${IMG}/field-pin.svg`}
              iconSize={[14.85, 18.52]}
              value={to}
              onChange={setTo}
              placeholder="Select destination city"
              type="to"
            />

            <div className="min-w-0">
              <span className={fieldLabel}>Journey Date</span>
              <div className={fieldBox}>
                <div className="relative flex min-w-0 flex-1 items-center gap-3 max-md:gap-5">
                  <Image src={`${IMG}/field-calendar.svg`} alt="" width={16.69} height={18.52} className="shrink-0" />
                  <div className="flex min-w-0 flex-col gap-px">
                    <span className="flex items-baseline gap-1 whitespace-nowrap">
                      <span className="font-jost text-[21px] leading-none font-semibold sm:text-[23px] lg:text-[26px] text-[var(--theme-text-primary)]">
                        {selected.format("DD")}
                      </span>
                      <span className="text-xs leading-4 font-semibold text-[#5a6588]">
                        {selected.format("MMM YYYY")}
                      </span>
                      <span className="text-[11px] leading-4 font-medium text-[var(--theme-text-secondary)]">
                        {selected.format("ddd")}
                      </span>
                    </span>
                  </div>
                  {/* Invisible picker layered over the date text opens the calendar on click. */}
                  <DatePicker
                    aria-label="Journey date"
                    value={selected}
                    allowClear={false}
                    inputReadOnly
                    disabledDate={(d) => d && d.isBefore(today, "day")}
                    onChange={(d) => d && setDate(d.format("YYYY-MM-DD"))}
                    className="absolute! inset-0 cursor-pointer opacity-0"
                  />
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1.5">
                  <button type="button" className={pill(isToday)} onClick={() => setDate(today.format("YYYY-MM-DD"))}>
                    Today
                  </button>
                  <button
                    type="button"
                    className={pill(isTomorrow)}
                    onClick={() => setDate(today.add(1, "day").format("YYYY-MM-DD"))}
                  >
                    Tomorrow
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSearch}
              className="flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--theme-search-bar-button-background)] text-[18px] font-bold text-[var(--theme-white)] shadow-lg transition-all hover:scale-[1.02] hover:bg-[var(--theme-hover)] hover:opacity-90 active:scale-[0.98] max-[777px]:mt-1 max-[777px]:text-[17px] max-[777px]:tracking-wide min-[700px]:h-15 min-[1000px]:h-20 min-[1000px]:w-37.5 min-[1205px]:w-42.5 min-[1400px]:h-18.75 min-[1400px]:w-47.5 sm:h-16.25"
            >
              Search
              <Image src={`${IMG}/search-arrow.svg`} alt="" width={13.5} height={13.5} className="max-md:size-4" />
            </button>
          </div>

          {recentSearches.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#f1f5f9] pt-3 md:mt-0">
              <span className="text-xs font-bold text-[var(--theme-text-primary)]">Recent searches</span>
              {recentSearches.map((route) => (
                <button
                  key={JSON.stringify([route.from, route.to])}
                  type="button"
                  onClick={() => setRoute(route)}
                  className="cursor-pointer rounded-lg bg-[#f1f5f9] px-2.5 py-1 text-xs font-medium text-[var(--theme-text-primary)] hover:bg-[#ffedd5]"
                >
                  {route.from} &rarr; {route.to}
                </button>
              ))}
            </div>
          )}
          <div className="hidden flex-wrap items-center gap-2 border-t border-[#f1f5f9] pt-[17px] pb-1 md:flex">
            <span className="text-xs leading-4 font-bold tracking-[0.6px] text-[var(--theme-text-primary)] uppercase">Popular Routes:</span>
            {POPULAR_ROUTES.map((route, i) => (
              <span key={`${route.from}-${route.to}`} className="flex items-center gap-2">
                {i > 0 && <span className="text-xs text-[#cbd5e1]">•</span>}
                <button
                  type="button"
                  onClick={() => setRoute(route)}
                  className="cursor-pointer rounded-lg bg-[#f1f5f9] px-2.5 py-1 text-xs leading-4 font-medium text-[var(--theme-text-primary)] transition-colors hover:bg-[#ffedd5]"
                >
                  {route.from} ⇄ {route.to}
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
