"use client";

import { inr } from "@/modules/bus/data/busResultsData";
import { fetchBusLandingCoupons } from "@/modules/bus/services/busBooking";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";

const IMG = "/images/bus/booking";
const card = "rounded-xl bg-[var(--theme-white)] p-5 drop-shadow-[1px_1px_5px_rgba(0,0,0,0.2)] sm:p-6";
const minimumFare = (coupon) => Math.max(0, Number(coupon.minAmount) || 0);

export function PriceDetails({ fare, seatCount, price, estimatedTotal }) {
  const isEstimate = estimatedTotal != null;
  const row = "flex items-center justify-between text-sm leading-5";
  return (
    <section className={card} aria-labelledby="price-details">
      <div className="flex items-center justify-between pb-2">
        <h2 id="price-details" className="text-xl leading-6 font-semibold text-[var(--theme-text-primary)]">
          Price Details
        </h2>
        <span className="rounded-full bg-[#e5eeff] px-2 py-0.5 text-[11px] leading-[14px] font-medium tracking-[0.33px] text-[#45464f]">
          {seatCount} {seatCount === 1 ? "Passenger" : "Passengers"}
        </span>
      </div>
      <div className="flex flex-col gap-[7.5px] pt-2 pb-6">
        {isEstimate ? (
          <div className={row}>
            <span className="text-[#45464f]">Selected seat fares (incl. GST)</span>
            <span className="font-medium text-[var(--theme-text-primary)]">{inr(estimatedTotal)}</span>
          </div>
        ) : <>
        <div className={row}>
          <span className="text-[#45464f]">
            Base Fare ({seatCount} {seatCount === 1 ? "Seat" : "Seats"} × {inr(price)})
          </span>
          <span className="font-medium text-[var(--theme-text-primary)]">{inr(fare.base)}</span>
        </div>
        <div className={row}>
          <span className="text-[#45464f]">Applicable GST &amp; Surcharges (5%)</span>
          <span className="font-medium text-[var(--theme-text-primary)]">{inr(fare.gst)}</span>
        </div>
        {fare.coupon && (
          <div className={`${row} text-[var(--theme-text-secondary)]`}>
            <span className="flex items-center gap-1 font-medium">
              <Image src={`${IMG}/tag.svg`} alt="" width={13.32} height={13.33} />
              Coupon Discount ({fare.coupon.code})
            </span>
            <span className="font-bold">- {inr(fare.discount)}</span>
          </div>
        )}
        </>}
      </div>
      <div className="flex flex-col gap-2 rounded-xl bg-[#eff4ff] p-4">
        <div className="flex items-start justify-between pt-1.5">
          <div className="flex flex-col gap-1">
            <span className="text-base leading-[22px] font-bold text-[var(--theme-text-primary)]">{isEstimate ? "Estimated Total" : "Total Amount"}</span>
            <span className="text-[11px] leading-[14px] font-medium tracking-[0.33px] text-[#45464f]">
              {isEstimate ? "GST breakdown shown on the payment page" : "Taxes & levies included"}
            </span>
          </div>
          <span className="text-xl leading-8 font-bold tracking-[-0.24px] text-[var(--theme-text-primary)]">{inr(isEstimate ? estimatedTotal : fare.total)}</span>
        </div>
        {!isEstimate && fare.discount > 0 && (
          <p className="flex min-h-[46px] items-center gap-1 rounded bg-[#ffdcbd] px-2 py-1 text-[11px] leading-[14px] font-medium tracking-[0.33px] text-[var(--theme-text-primary)]">
            <Image src={`${IMG}/piggy.svg`} alt="" width={13.33} height={12.67} />
            <span>
              Awesome! You are saving <strong>{inr(fare.discount)}</strong> on this booking.
            </span>
          </p>
        )}
      </div>
    </section>
  );
}

export function PromoCard({ baseFare }) {
  const [input, setInput] = useState("");
  const [previewCode, setPreviewCode] = useState(null);
  const [feedback, setFeedback] = useState("");
  const { data = [], isPending, isError } = useQuery({
    queryKey: ["bus-landing-coupons"],
    queryFn: fetchBusLandingCoupons,
  });
  const offers = data.filter((coupon) =>
    typeof coupon?.code === "string" && coupon.code.trim() &&
    (coupon.discountType === "percent" || coupon.discountType === "flat") &&
    Number.isFinite(Number(coupon.discountValue)) && Number(coupon.discountValue) > 0
  );
  const preview = offers.find((coupon) => coupon.code === previewCode && baseFare >= minimumFare(coupon));
  const others = offers.filter((coupon) => coupon.code !== preview?.code);
  const savings = (coupon) => {
    const value = Number(coupon.discountValue);
    const discount = coupon.discountType === "percent" ? Math.round(baseFare * value / 100) : value;
    const cap = Number(coupon.maxDiscountAmount);
    return Math.min(discount, baseFare, cap > 0 ? cap : Infinity);
  };

  const apply = (code) => {
    const c = offers.find((coupon) => coupon.code.trim().toUpperCase() === code.trim().toUpperCase());
    if (!c) {
      setFeedback("That coupon code isn't recognized.");
      return;
    }
    const minAmount = minimumFare(c);
    if (baseFare < minAmount) {
      setFeedback(`${c.code} needs a seat fare of at least ${inr(minAmount)}.`);
      return;
    }
    setPreviewCode(c.code);
    setInput("");
    setFeedback("");
  };

  return (
    <section className={card} aria-labelledby="promo-title">
      <div className="flex items-center justify-between pb-2">
        <h2 id="promo-title" className="text-xl leading-[22px] font-semibold text-[var(--theme-text-primary)]">
          Offers &amp; Promo Code
        </h2>
        <Image src={`${IMG}/ticket.svg`} alt="" width={15} height={12} />
      </div>

      {preview && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-[#eff4ff] p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-base leading-[22px] font-bold tracking-[0.4px] text-[var(--theme-text-primary)]">
              <Image src={`${IMG}/applied.svg`} alt="" width={16.67} height={16.67} />
              {preview.code}
            </span>
            <button
              type="button"
              onClick={() => {
                setPreviewCode(null);
                setFeedback("");
              }}
              className="cursor-pointer text-[11px] leading-[14px] font-medium tracking-[0.33px] text-[#dc2626]"
            >
              Remove
            </button>
          </div>
          <p className="text-xs leading-4 text-[#45464f]">
            {preview.title}. Estimated savings <strong>{inr(savings(preview))}</strong>.
          </p>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (offers.length && input.trim()) apply(input);
        }}
        className="flex items-center gap-1 pt-4"
      >
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value.toUpperCase());
            setFeedback("");
          }}
          placeholder="ENTER COUPON CODE"
          aria-label="Coupon code"
          className="h-8 min-w-0 flex-1 rounded-lg bg-[#eff4ff] px-4 text-xs text-[var(--theme-text-primary)] uppercase outline-none placeholder:text-[#999] focus:ring-1 focus:ring-[var(--theme-border)]"
        />
        <button
          type="submit"
          disabled={!offers.length}
          className="cursor-pointer rounded-lg bg-[var(--theme-primary)] px-4 py-2 text-xs leading-4 font-semibold tracking-[0.24px] text-[var(--theme-white)] hover:bg-[var(--theme-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Preview
        </button>
      </form>

      <p className="pt-2 text-xs leading-4 text-[#45464f]">Offer previews only. Bus checkout currently charges the displayed fare.</p>
      {feedback && <p role="status" className="pt-2 text-xs leading-4 text-[#b42318]">{feedback}</p>}
      {isPending && <p role="status" className="pt-2 text-xs text-[#45464f]">Loading bus offers…</p>}
      {!isPending && !offers.length && (
        <p role="status" className="pt-2 text-xs text-[#45464f]">
          {isError ? "Unable to load bus offers." : "No bus offers available."}
        </p>
      )}

      {others.length > 0 && (
        <div className="flex flex-col gap-2 pt-5">
          <p className="text-[11px] leading-[14px] font-medium tracking-[0.55px] text-[#45464f] uppercase">{preview ? "More offers" : "Offers to preview"}</p>
          {others.map((c) => {
            const minAmount = minimumFare(c);
            const offerLabel = baseFare < minAmount ? `Min. ${inr(minAmount)}` : `Save ${inr(savings(c))}`;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => apply(c.code)}
                className="flex w-full cursor-pointer items-start gap-2 rounded-lg bg-[#eff4ff] p-2 text-left hover:ring-1 hover:ring-[var(--theme-border)]/30"
              >
                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-black" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs leading-4 font-bold tracking-[0.24px] text-[var(--theme-text-primary)]">{c.code}</span>
                    <span className="shrink-0 text-[11px] leading-[14px] font-bold tracking-[0.33px] text-[var(--theme-text-secondary)]">{offerLabel}</span>
                  </span>
                  <span className="text-xs leading-4 text-[#45464f]">{c.title}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
