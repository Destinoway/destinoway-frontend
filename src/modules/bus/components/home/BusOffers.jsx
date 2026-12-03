"use client";

import { fetchBusLandingCoupons } from "@/modules/bus/services/busBooking";
import { useQuery } from "@tanstack/react-query";
import { App } from "antd";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

const ARROW_MASK = "url(/images/bus/offer-arrow-mask.png)";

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
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
        }}
      />
    </button>
  );
}

function OfferCard({ offer, onCopy }) {
  const discount = offer.discountType === "percent"
    ? `${offer.discountValue}% off`
    : `₹${offer.discountValue} off`;
  const endDate = new Date(offer.validity?.endDate ?? NaN);
  return (
    <article
      className="flex w-[280px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[var(--theme-white)]"
    >
      {offer.image && (
        <Image
          src={offer.image}
          alt=""
          width={280}
          height={112}
          unoptimized
          className="h-28 w-full object-cover"
        />
      )}
      <div className="flex flex-1 flex-col items-start gap-2 p-4">
        <h3 className="font-bold text-[var(--theme-text-primary)]">{offer.title}</h3>
        <p className="text-sm text-[#475569]">
          {discount}{offer.maxDiscountAmount > 0 && ` · Up to ₹${offer.maxDiscountAmount}`}
        </p>
        {Number.isFinite(endDate.getTime()) && (
          <p className="text-xs text-[#64748b]">
            Valid until {endDate.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}
          </p>
        )}
        <button
          type="button"
          onClick={() => onCopy(offer.code)}
          title="Copy code"
          className="mt-auto cursor-pointer rounded border border-dashed px-3 py-1 font-mono text-xs font-semibold"
        >
          {offer.code}
        </button>
      </div>
    </article>
  );
}

export default function BusOffers() {
  const { message } = App.useApp();
  const trackRef = useRef(null);
  const { data: offers = [], isPending, isError } = useQuery({
    queryKey: ["bus-landing-coupons"],
    queryFn: fetchBusLandingCoupons,
  });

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
            {["Primo", "Bank/UPI"].map((label) => (
                <button
                  key={label}
                  type="button"
                  disabled
                  className="shrink-0 rounded-full border border-[#e2e8f0] px-4 py-2 text-xs font-semibold text-[#475569]"
                >
                  {label}
                </button>
            ))}
            <Link
              href="/gift-cards"
              className="shrink-0 pl-2 text-xs leading-4 font-bold whitespace-nowrap text-[#d32f2f] hover:underline"
            >
              View All Offers →
            </Link>
          </div>
        </div>

        <div className="relative">
          {offers.length > 0 && <ArrowButton direction="prev" onClick={() => scroll(-1)} />}
          <div
            ref={trackRef}
            className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {isPending && <p role="status">Loading bus offers…</p>}
            {isError && !offers.length && <p role="status">Unable to load bus offers.</p>}
            {!isPending && !isError && !offers.length && <p>No bus offers available.</p>}
            {offers.map((offer) => (
              <OfferCard key={offer._id ?? offer.code} offer={offer} onCopy={copyCode} />
            ))}
          </div>
          {offers.length > 0 && <ArrowButton direction="next" onClick={() => scroll(1)} />}
        </div>
      </div>
    </section>
  );
}
