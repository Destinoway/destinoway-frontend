"use client";

import { inr } from "@/modules/bus/data/busResultsData";
import { fetchBusLandingCoupons } from "@/modules/bus/services/busBooking";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";

const IMG = "/images/bus/booking";
const card = "rounded-2xl bg-[var(--theme-white)] p-5 shadow-[0_3px_10px_rgba(0,0,0,0.18)] sm:p-6";
const minimumFare = (coupon) => Math.max(0, Number(coupon.minAmount) || 0);

export function formatAmount(amount, currency = "INR") {
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(currency)) return "Pending";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount);
}

export function PriceDetails({ seatCount, pricing, estimatedTotal, seatQuote, selectedCode, rows }) {
  const breakdown = pricing ? pricing.fareBreakdown : seatQuote;
  const currency = pricing?.currency ?? "INR";
  const applied = pricing?.appliedCoupon;
  const code = (typeof applied === "string" ? applied : applied?.code) ?? selectedCode;
  const discount = breakdown?.couponDiscount ?? pricing?.couponDiscount;
  const isEstimate = estimatedTotal != null && !Number.isFinite(breakdown?.finalPayable ?? pricing?.amount);
  const items = rows ?? [
    {
      label: breakdown ? "Ticket fare" : "Seat fare (incl. GST)",
      value: formatAmount(breakdown?.ticketFare ?? pricing?.seatFareBeforeCoupon ?? pricing?.amount ?? estimatedTotal, currency),
    },
    { label: "GST", value: formatAmount(breakdown?.gstAmount, currency) },
    {
      label: code ? `Coupon discount (${code})` : "Coupon discount",
      value: Number.isFinite(discount) ? formatAmount(discount ? -discount : 0, currency) : isEstimate && code ? "Pending" : "—",
    },
  ];
  const total = breakdown?.finalPayable ?? pricing?.amount ?? estimatedTotal;
  return (
    <section className={card} aria-labelledby="price-details">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="price-details" className="text-xl font-semibold text-[var(--theme-text-primary)]">Price Details</h2>
        <span className="rounded-full bg-[#e5eeff] px-2 py-0.5 text-[11px] text-[#45464f]">
          {seatCount} {seatCount === 1 ? "Passenger" : "Passengers"}
        </span>
      </div>
      <dl className="mt-6 space-y-3 text-sm text-[#45464f]">
        {items.map(({ label, value, key }) => (
          <div key={key ?? label} className="flex justify-between gap-3">
            <dt>{label}</dt>
            <dd className="text-right font-medium text-[var(--theme-text-primary)]">{value}</dd>
          </div>
        ))}
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-[#eff4ff] p-4 text-[var(--theme-text-primary)] [margin-top:1.5rem]">
          <dt className="space-y-1">
            <span className="block text-base font-bold">{isEstimate ? "Estimated Total" : "Final Payable"}</span>
            {isEstimate && (
              <span className="block text-[11px] font-medium text-[#45464f]">
                {seatQuote ? "Includes GST. Review the final fare on the payment page." : "Review GST and any coupon discount on the payment page."}
              </span>
            )}
          </dt>
          <dd className="shrink-0 text-xl font-bold tabular-nums">{formatAmount(total, currency)}</dd>
        </div>
      </dl>
    </section>
  );
}

export function OffersCard({ action, children }) {
  return (
    <section className={card} aria-labelledby="promo-title">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <h2 id="promo-title" className="text-xl font-semibold text-[var(--theme-text-primary)]">Offers &amp; Promo Code</h2>
        <Image src={`${IMG}/ticket.svg`} alt="" width={15} height={12} />
      </div>
      {children}
      {action && <div className="mt-3 flex justify-end">{action}</div>}
    </section>
  );
}

export function PromoCard({ baseFare, selectedCode, onSelect }) {
  const [input, setInput] = useState("");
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
    if (!onSelect(c.code)) {
      setFeedback("Could not save your coupon selection in this tab.");
      return;
    }
    setInput("");
    setFeedback("");
  };

  return (
    <OffersCard>
      <PromoControls
        selectedCode={selectedCode}
        offers={offers}
        submitDisabled={!offers.length}
        code={input}
        onCodeChange={(value) => {
          setInput(value);
          setFeedback("");
        }}
        onSelect={apply}
        onRemove={() => setFeedback(onSelect(null) ? "" : "Could not remove your coupon selection in this tab.")}
        buttonLabel="Select"
      >
        <p className="pt-2 text-xs leading-4 text-[#45464f]">Your code will be checked when you proceed to payment.</p>
        {feedback && <p role="status" className="pt-2 text-xs leading-4 text-[#b42318]">{feedback}</p>}
        {isPending && <p role="status" className="pt-2 text-xs text-[#45464f]">Loading bus offers...</p>}
        {!isPending && !offers.length && (
          <p role="status" className="pt-2 text-xs text-[#45464f]">
            {isError ? "Unable to load bus offers." : "No bus offers available."}
          </p>
        )}
      </PromoControls>
    </OffersCard>
  );
}

function PromoControls({ selectedCode, offers, disabled, submitDisabled = disabled, code, onCodeChange, onSelect, onRemove, buttonLabel, children }) {
  const otherOffers = offers.map((offer) => typeof offer === "string" ? { code: offer } : offer)
    .filter((offer) => offer?.code && offer.code !== selectedCode);

  return (
    <>
      {selectedCode && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-[#eff4ff] p-4">
          <span className="flex min-w-0 items-center gap-1 break-all text-base font-bold tracking-[0.4px] text-[var(--theme-text-primary)]">
            <Image className="shrink-0" src={`${IMG}/applied.svg`} alt="" width={17} height={17} />
            {selectedCode}
          </span>
          <button type="button" disabled={disabled} onClick={onRemove} className="cursor-pointer text-xs font-medium text-red-600 disabled:cursor-not-allowed disabled:opacity-50">
            Remove
          </button>
        </div>
      )}
      <form className="flex items-center gap-1" onSubmit={(event) => {
        event.preventDefault();
        if (!submitDisabled && code.trim()) void onSelect(code);
      }}>
        <input
          aria-label="Coupon code"
          placeholder="ENTER COUPON CODE"
          value={code}
          disabled={disabled}
          onChange={(event) => onCodeChange(event.target.value.toUpperCase())}
          className="h-8 min-w-0 flex-1 rounded-xl bg-[#eff4ff] px-4 text-xs text-[var(--theme-text-primary)] uppercase outline-none placeholder:text-[#999] focus:ring-1 focus:ring-[var(--theme-border)] disabled:opacity-50"
        />
        <button type="submit" disabled={submitDisabled} className="h-8 cursor-pointer rounded-xl bg-[var(--theme-primary)] px-4 text-xs font-semibold text-[var(--theme-white)] hover:bg-[var(--theme-hover)] disabled:cursor-not-allowed disabled:opacity-50">
          {buttonLabel}
        </button>
      </form>
      {children}
      {otherOffers.length > 0 && (
        <div className="flex flex-col gap-2 pt-6">
          <p className="mb-1 text-[11px] font-medium tracking-wide text-[#45464f] uppercase">{selectedCode ? "More offers" : "Available offers"}</p>
          {otherOffers.map((offer) => {
            const minAmount = minimumFare(offer);
            return (
              <button key={offer.code} type="button" disabled={disabled} onClick={() => onSelect(offer.code)} className="flex w-full cursor-pointer items-start gap-2 rounded-xl bg-[#eff4ff] p-2 text-left hover:ring-1 hover:ring-[var(--theme-border)] disabled:cursor-not-allowed disabled:opacity-50">
                <span aria-hidden="true" className="mt-0.5 size-4 shrink-0 rounded-full border border-[var(--theme-text-primary)]" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="break-all text-[var(--theme-text-primary)]">{offer.code}</span>
                    {minAmount > 0 && <span className="shrink-0 text-[var(--theme-text-secondary)]">Min. {inr(minAmount)}</span>}
                  </span>
                  {offer.title && <span className="block text-xs text-[#45464f]">{offer.title}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

export function ConfirmedPromoControls({ appliedCode, offers, disabled, busy, locked, code, onCodeChange, onApply }) {
  return (
    <PromoControls
      selectedCode={appliedCode}
      offers={offers}
      disabled={disabled}
      submitDisabled={disabled || !code.trim()}
      code={code}
      onCodeChange={onCodeChange}
      onSelect={onApply}
      onRemove={() => onApply(null)}
      buttonLabel="Apply"
    >
      {busy && <p role="status" className="pt-2 text-xs text-[#45464f]">Updating offers...</p>}
      {locked && <p className="pt-2 text-xs text-[#45464f]">Promo code changes are locked for this checkout.</p>}
    </PromoControls>
  );
}
