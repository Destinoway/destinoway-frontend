"use client";

import { OFFER_FILTERS, OFFERS } from "@/modules/bus/data/busHomeData";
import { fetchBusLandingCoupons } from "@/modules/bus/services/busBooking";
import { useQuery } from "@tanstack/react-query";
import { App } from "antd";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

const ARROW_MASK = "url(/images/bus/offer-arrow-mask.png)";

const OFFER_CARD_CLASS =
  "relative flex h-[198px] w-[280px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl p-[17px] drop-shadow-[1px_2px_5.35px_rgba(0,0,0,0.1)] md:w-auto md:min-w-[260px] md:max-w-[max(260px,calc((100%-3rem)/4))] md:flex-1";

function ArrowButton({ direction, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === "prev" ? "Previous offers" : "Next offers"}
      className={`absolute top-1/2 z-10 hidden size-[30px] -translate-y-1/2 cursor-pointer items-center justify-center min-[1330px]:flex ${
        direction === "prev" ? "-left-11" : "-right-11"
      }`}
    >
      <span
        className={`block size-[30px] bg-[#1e1e1e] ${direction === "prev" ? "rotate-90" : "-rotate-90"}`}
        style={{
          maskImage: ARROW_MASK,
          WebkitMaskImage: ARROW_MASK,
          maskSize: "contain",
          WebkitMaskSize: "contain",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
        }}
      />
    </button>
  );
}

function getOfferStyle(offer) {
  return OFFERS.find((style) => style.code === offer.code)
    ?? OFFERS.find((style) => style.category === offer.category)
    ?? OFFERS[0];
}

function OfferCard({ offer, onCopy }) {
  const appearance = getOfferStyle(offer);
  const discount = offer.discountType === "percent"
    ? `${offer.discountValue}% off`
    : `₹${offer.discountValue} off`;
  const endDate = new Date(offer.validity?.endDate ?? NaN);
  const validTill = Number.isFinite(endDate.getTime())
    ? `Valid till ${endDate.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}`
    : null;
  return (
    <article
      className={offer.image ? OFFER_CARD_CLASS : `${OFFER_CARD_CLASS} border`}
      style={{ backgroundImage: appearance.gradient, borderColor: appearance.border }}
    >
      {!offer.image && appearance.shadows.map((s) => (
        <Image
          key={s.src}
          src={s.src}
          alt=""
          width={s.style.width}
          height={s.style.height}
          className="pointer-events-none absolute"
          style={s.style}
        />
      ))}
      {offer.image ? (
        <Image
          src={offer.image}
          alt=""
          fill
          unoptimized
          className="pointer-events-none scale-110 object-cover"
        />
      ) : (
        <Image
          src={appearance.art.src}
          alt=""
          width={appearance.art.w}
          height={appearance.art.h}
          sizes="200px"
          className="pointer-events-none absolute object-cover"
          style={appearance.art.style}
        />
      )}

      <div className="relative flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span
            className="flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] leading-[16.5px] font-bold tracking-[0.275px] text-[var(--theme-white)] uppercase"
            style={{ backgroundColor: appearance.tagBg }}
          >
            {appearance.tagIcon && <Image src={appearance.tagIcon} alt="" width={11} height={10.5} />}
            {appearance.tag}
          </span>
          <span className="text-[11px] leading-[16.5px] font-medium text-[#475569]">{validTill}</span>
        </div>
        <h3 className="pt-1 text-base leading-[22px] font-bold text-[var(--theme-text-primary)]">{offer.title}</h3>
        <p className="max-w-[230px] text-xs leading-4 text-[#475569]">{discount}{offer.maxDiscountAmount > 0 && ` · Up to ₹${offer.maxDiscountAmount}`}</p>
      </div>

      <div className="relative w-fit border-t pt-[13px]" style={{ borderColor: appearance.divider }}>
        <button
          type="button"
          onClick={() => onCopy(offer.code)}
          title="Copy code"
          className="cursor-pointer rounded border border-dashed bg-[var(--theme-white)] px-[11px] py-[5px] font-mono text-[11px] leading-4 font-semibold tracking-[0.6px] text-[var(--theme-text-primary)] sm:text-xs"
          style={{ borderColor: appearance.codeBorder }}
        >
          {offer.code}
        </button>
      </div>
    </article>
  );
}

export default function BusOffers() {
  const { message } = App.useApp();
  const [filter, setFilter] = useState("all");
  const trackRef = useRef(null);

  const { data: offers = [], isPending, isError } = useQuery({
    queryKey: ["bus-landing-coupons"],
    queryFn: fetchBusLandingCoupons,
  });
  const visible = filter === "all"
    ? offers
    : offers.filter((offer) => getOfferStyle(offer).category === filter);

  const selectFilter = (key) => {
    setFilter(key);
    trackRef.current?.scrollTo({ left: 0, behavior: "instant" });
  };

  const scroll = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth / 2), behavior: "smooth" });
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      message.success({ content: `Code ${code} copied`, key: "offer-copy" });
    } catch {
      message.info({ content: `Use code ${code} at checkout`, key: "offer-copy" });
    }
  };

  return (
    <section className="mx-auto mt-6 w-full max-w-[1233px] px-2.5 sm:px-4">
      <div className="relative flex flex-col gap-6 rounded-[14px] bg-[rgba(226,145,16,0.18)] px-4 py-[18px]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <Image src="/images/bus/offers-tag.svg" alt="" width={18.31} height={18.33} />
              <h2 className="text-2xl leading-8 font-bold text-[var(--theme-text-primary)]">Offers For You</h2>
            </div>
            <p className="text-sm leading-5 text-[#64748b]">
              Explore hot verified promo codes, cashback, and exclusive fleet discounts.
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {OFFER_FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectFilter(f.key)}
                  className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-[15px] py-[7px] text-xs leading-4 whitespace-nowrap ${
                    active
                      ? "bg-[var(--theme-primary)] font-bold text-[var(--theme-white)]"
                      : "border border-[#e2e8f0] bg-[var(--theme-white)] font-semibold text-[#334155] hover:border-[var(--theme-primary)]"
                  }`}
                >
                  {f.icon && <Image src={f.icon} alt="" width={13.42} height={11.08} />}
                  {f.label}
                </button>
              );
            })}
            <Link
              href="/gift-cards"
              className="shrink-0 pl-2 text-xs leading-4 font-bold whitespace-nowrap text-[#d32f2f] hover:underline"
            >
              View All Offers →
            </Link>
          </div>
        </div>

        <div className="relative">
          {visible.length > 0 && <ArrowButton direction="prev" onClick={() => scroll(-1)} />}
          <div
            ref={trackRef}
            className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {isPending && (
              <>
                <span role="status" className="sr-only">Loading bus offers</span>
                {[1, 2, 3, 4].map((card) => (
                  <div
                    key={card}
                    aria-hidden="true"
                    className={OFFER_CARD_CLASS + " border border-[#e2e8f0] bg-[var(--theme-white)]"}
                  >
                    <div className="space-y-3 motion-safe:animate-pulse">
                      <div className="flex justify-between">
                        <div className="h-5 w-14 rounded-md bg-[#e9edf3]" />
                        <div className="h-3 w-20 rounded bg-[#e9edf3]" />
                      </div>
                      <div className="h-4 w-2/3 rounded bg-[#e9edf3]" />
                      <div className="h-3 w-1/2 rounded bg-[#e9edf3]" />
                    </div>
                    <div className="h-7 w-24 rounded bg-[#e9edf3] motion-safe:animate-pulse" />
                  </div>
                ))}
              </>
            )}
            {isError && !offers.length && <p role="status">Unable to load bus offers.</p>}
            {!isPending && !isError && !visible.length && <p>No bus offers available.</p>}
            {visible.map((offer) => (
              <OfferCard key={offer._id ?? offer.code} offer={offer} onCopy={copyCode} />
            ))}
          </div>
          {visible.length > 0 && <ArrowButton direction="next" onClick={() => scroll(1)} />}
        </div>
      </div>
    </section>
  );
}
