"use client";

import { useAuthGuard } from "@/modules/auth/hooks/useAuthGuard";
import { createBusItinerary, updateBusPaymentCoupon } from "@/modules/bus/services/busBooking";
import { busPaymentHref, busSearchHref } from "@/modules/bus/utils/busSearchHref";
import { App } from "antd";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import BookingSkeleton from "./BookingSkeleton";
import {
  TripSummary,
  readBookingSession,
  useHydrated,
  writeBookingSession,
} from "./bookingShared";
import { ConfirmedPromoControls, formatAmount, OffersCard, PriceDetails, PromoCard } from "./FareSidebar";
import TravelerDetails from "./TravelerDetails";

const IMG = "/images/bus/booking";
const card = "rounded-xl bg-[var(--theme-white)] p-4 sm:p-6";

const emptyPassenger = (seat) => {
  const gender = seat.state === "availableFemale" ? "Female" : seat.state === "availableMale" ? "Male" : "";
  return { title: gender === "Female" ? "Ms." : "Mr.", first: "", last: "", age: "", gender };
};

function validate(passengers, seats, contact) {
  const errs = passengers.map((p, i) => {
    const e = {};
    if (!/^[A-Za-z][A-Za-z .'-]{1,}$/.test(p.first.trim())) e.first = "Enter a valid first name";
    if (!/^[A-Za-z][A-Za-z .'-]{0,}$/.test(p.last.trim())) e.last = "Enter a valid last name";
    const age = Number(p.age);
    if (!p.age || !Number.isInteger(age) || age < 1 || age > 120) e.age = "Enter age (1–120)";
    if (!p.gender) e.gender = "Select gender";
    const seat = seats[i];
    if (seat.state === "availableFemale" && p.gender && p.gender !== "Female") e.gender = "This seat is for female passengers";
    if (seat.state === "availableMale" && p.gender && p.gender !== "Male") e.gender = "This seat is for male passengers";
    return e;
  });
  const contactErr = {};
  if (!/^[6-9]\d{9}$/.test(contact.phone)) contactErr.phone = "Enter a valid 10-digit mobile number";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) contactErr.email = "Enter a valid email address";
  const ok = errs.every((e) => !Object.keys(e).length) && !Object.keys(contactErr).length;
  return { errs, contactErr, ok };
}

export default function BusBooking({ params }) {
  const { message } = App.useApp();
  const router = useRouter();
  const hydrated = useHydrated();
  const { session, isAuthenticated, requireAuth } = useAuthGuard();
  const searchHref = busSearchHref(params);

  // Restores what the user typed if they come back from the payment page.
  // (Initialisers run in the browser; the page renders a skeleton until hydrated.)
  const [saved] = useState(() => (typeof window === "undefined" ? null : readBookingSession(params)));
  const [passengers, setPassengers] = useState(
    () => (saved?.selection?.seats || []).map((seat, index) => saved?.passengers?.[index] ?? emptyPassenger(seat)),
  );
  // null = not edited yet, so fall back to the logged-in user's details.
  const [contactEdits, setContactEdits] = useState(() => saved?.contact || { phone: null, email: null });
  const [errors, setErrors] = useState({ errs: [], contactErr: {} });
  const [travelerOpen, setTravelerOpen] = useState(true);
  const [selectedCouponCode, setSelectedCouponCode] = useState(saved?.selectedCouponCode ?? null);
  const [review, setReview] = useState(saved?.itinerary);
  const [couponInput, setCouponInput] = useState("");

  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);

  const user = session?.user;
  const contact = {
    phone: contactEdits.phone ?? String(user?.phone || user?.mobile || "").replace(/\D/g, "").slice(-10),
    email: contactEdits.email ?? (user?.email || ""),
  };
  const setContact = (next) => setContactEdits(next);

  if (!hydrated) return <BookingSkeleton />;

  const booking = saved?.selection;
  if (!booking) {
    return (
      <div className="min-h-[60vh] bg-[var(--theme-website-background)] px-4 py-16">
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl bg-[var(--theme-white)] p-8 text-center shadow-[1px_1px_10px_rgba(0,0,0,0.1)]">
          <h1 className="text-xl font-bold text-[var(--theme-text-primary)]">We couldn&apos;t load this booking</h1>
          <p className="text-sm text-[#45464f]">Please select seats and boarding and dropping points again.</p>
          <Link href={searchHref} className="rounded-lg bg-[var(--theme-primary)] px-6 py-2.5 text-sm font-bold text-[var(--theme-white)]">
            Back to bus results
          </Link>
        </div>
      </div>
    );
  }

  const { bus, seats, pickup, drop, fareBreakdown: seatQuote } = booking;
  const estimatedFare = seatQuote?.seatFareBeforeCoupon ?? seats.reduce((total, seat) => total + seat.price, 0);
  const pricing = isAuthenticated && (!saved?.checkoutOwner || saved.checkoutOwner === user?.id) && review?.bookingId
    ? review
    : null;
  const appliedCode = typeof pricing?.appliedCoupon === "string" ? pricing.appliedCoupon : pricing?.appliedCoupon?.code;
  const couponLocked = Boolean(pricing?.checkout || pricing?.couponLocked || pricing?.state !== "ready");

  const selectCoupon = (code) => {
    if (!writeBookingSession(params, { selectedCouponCode: code })) return false;
    setSelectedCouponCode(code);
    return true;
  };

  const confirmCoupon = async (code) => {
    if (submitting.current || couponLocked) return;
    submitting.current = true;
    setBusy(true);
    try {
      const update = await updateBusPaymentCoupon(pricing.bookingId, code?.trim().toUpperCase() || null);
      const next = { ...pricing, ...update };
      if (!writeBookingSession(params, { itinerary: next, selectedCouponCode: null })) {
        throw new Error("Could not save the confirmed coupon in this tab.");
      }
      setReview(next);
      setSelectedCouponCode(null);
      setCouponInput("");
    } catch (error) {
      message.error(error.response?.data?.message || error.message || "Could not update the coupon.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const proceed = async () => {
    if (submitting.current) return;
    const previous = readBookingSession(params);
    if (previous?.checkoutOwner && previous.checkoutOwner !== user?.id) {
      if (!isAuthenticated) requireAuth();
      else message.error("Sign in with the account that started this booking.");
      return;
    }
    const previousItineraries = [previous?.itinerary, ...Object.values(previous?.itineraries ?? {})];
    if (previousItineraries.some((itinerary) => itinerary?.bookingId)) {
      router.push(busPaymentHref(params));
      return;
    }
    if (previousItineraries.some((itinerary) => itinerary?.state === "pending")) {
      message.error("Seat booking could not be confirmed. Contact support before booking these seats again.");
      return;
    }
    const result = validate(passengers, seats, contact);
    setErrors(result);
    if (!result.ok) {
      const travelerBad = result.errs.some((e) => Object.keys(e).length);
      if (travelerBad) setTravelerOpen(true);
      message.error({ content: "Please fix the highlighted details", key: "bus-booking" });
      setTimeout(() => {
        document.getElementById(travelerBad ? "traveler-details" : "contact-info")?.scrollIntoView({ behavior: "smooth" });
      }, 50);
      return;
    }
    const details = { passengers, contact: { ...contact, email: contact.email.trim() } };
    if (!writeBookingSession(params, details)) {
      message.error("Could not save your booking details in this tab.");
      return;
    }
    if (!isAuthenticated) {
      requireAuth();
      return;
    }

    const { tui, busServiceId } = bus.seatLayoutRequest;
    submitting.current = true;
    setBusy(true);
    try {
      if (!writeBookingSession(params, { itinerary: { state: "pending" }, checkoutOwner: user.id })) {
        throw new Error("Could not save your booking progress in this tab.");
      }
      let itinerary;
      try {
        itinerary = await createBusItinerary({
          tui,
          busServiceId: String(busServiceId),
          seatNames: seats.map((seat) => String(seat.id)),
          buid: String(pickup.id),
          duid: String(drop.id),
          passengers: passengers.map((passenger) => ({
            title: passenger.title.replace(/\.$/, "").toUpperCase(),
            firstName: passenger.first.trim(),
            lastName: passenger.last.trim(),
            age: Number(passenger.age),
          })),
          contact: details.contact,
        });
      } catch (error) {
        const status = error.response?.status;
        if (status >= 400 && status < 500 && status !== 408) {
          if (!writeBookingSession(params, { itinerary: { state: "failed" } })) {
            throw new Error("Could not save your booking progress in this tab.");
          }
          throw new Error(error.response?.data?.message || "The selected seats could not be booked. Please try again.");
        }
        throw new Error("Seat booking could not be confirmed. Contact support before booking these seats again.");
      }
      const ready = { ...itinerary, state: "ready" };
      if (!writeBookingSession(params, { itinerary: ready })) {
        throw new Error("Could not save your booking progress in this tab.");
      }
      if (selectedCouponCode && selectedCouponCode !== itinerary.appliedCoupon?.code && selectedCouponCode !== itinerary.appliedCoupon) {
        try {
          const update = await updateBusPaymentCoupon(itinerary.bookingId, selectedCouponCode);
          const next = { ...ready, ...update };
          if (!writeBookingSession(params, { itinerary: next, selectedCouponCode: null })) {
            throw new Error("Could not save the confirmed coupon in this tab.");
          }
          setSelectedCouponCode(null);
        } catch (error) {
          message.error(error.response?.data?.message || error.message || "Could not confirm the selected coupon.");
        }
      }
      router.push(busPaymentHref(params));
    } catch (error) {
      message.error(error.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const field = (err) =>
    `flex h-[46px] items-center rounded-lg bg-[#eff4ff] ring-1 focus-within:ring-[var(--theme-border)] ${err ? "ring-[#dc2626]" : "ring-transparent"}`;

  return (
    <div className="relative min-h-screen bg-[#d5e0e6] pb-16 lg:pb-28">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[146px] bg-[#05144b]" />

      <div className="relative mx-auto max-w-[1283px] px-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-8 pb-6">
          <Link href={searchHref} className="flex items-center gap-1 text-sm leading-4 font-semibold text-[var(--theme-white)] hover:underline">
            <span aria-hidden>←</span> Back to Seat Selection
          </Link>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,32%)]">
          <div className="flex min-w-0 flex-col gap-6">
            <TripSummary bus={bus} seats={seats} pickup={pickup} drop={drop} date={params} />

            {!isAuthenticated && (
              <div className="flex flex-col gap-3 rounded-xl bg-[var(--theme-white)] p-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#07164c]">
                    <Image src={`${IMG}/account.svg`} alt="" width={18.33} height={18.33} />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-base leading-5 font-semibold tracking-[0.14px] text-[var(--theme-text-primary)]">Have a Destinoway Account?</p>
                    <p className="text-xs leading-4 text-[#45464f]">
                      Log in to continue to payment and find your ticket in booking history.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => requireAuth()}
                  className="h-[38px] shrink-0 cursor-pointer rounded-lg bg-[var(--theme-secondary)] px-6 text-xs leading-4 font-semibold tracking-[0.24px] text-[var(--theme-white)] hover:bg-[var(--theme-hover)]"
                >
                  Quick Log In
                </button>
              </div>
            )}

            <fieldset disabled={Boolean(pricing) || busy} className="contents">
              <TravelerDetails
                seats={seats}
                passengers={passengers}
                setPassengers={setPassengers}
                errors={errors.errs}
                open={travelerOpen}
                setOpen={setTravelerOpen}
              />

              <section id="contact-info" className={`${card} scroll-mt-6 sm:min-h-[196px] drop-shadow-[1px_1px_5px_rgba(0,0,0,0.2)]`}>
                <h2 className="text-xl leading-6 font-semibold text-[var(--theme-text-primary)] sm:text-2xl">Contact Information</h2>
                <p className="pt-1.5 pb-4 text-xs leading-4 text-[#45464f]">
                  Enter the contact details for this booking.
                </p>
                <div className="grid grid-cols-1 gap-4 pb-2 md:grid-cols-2">
                  <div className="flex flex-col gap-2.5">
                    <label htmlFor="bus-phone" className="text-sm leading-[14px] font-medium tracking-[0.33px] text-[#45464f]">
                      Mobile Phone Number *
                    </label>
                    <div className={`${field(errors.contactErr.phone)} px-2`}>
                      <span className="flex items-center gap-1 px-1 text-xs font-semibold tracking-[0.24px] text-[var(--theme-text-primary)]">
                        <span aria-hidden>🇮🇳</span> +91
                      </span>
                      <span className="mx-1 h-5 w-px bg-[#c6c5d1]" />
                      <input
                        id="bus-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        value={contact.phone}
                        onChange={(e) => setContact({ ...contact, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                        placeholder="98230 44912"
                        className="min-w-0 flex-1 bg-transparent px-1 text-sm text-[var(--theme-text-primary)] outline-none placeholder:text-[#999]"
                      />
                      <Image src={`${IMG}/phone.svg`} alt="" width={15.25} height={16.5} className="mr-1" />
                    </div>
                    {errors.contactErr.phone && <span className="text-[11px] text-[#dc2626]">{errors.contactErr.phone}</span>}
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <label htmlFor="bus-email" className="text-sm leading-[14px] font-medium tracking-[0.33px] text-[#45464f]">
                      Email Address *
                    </label>
                    <div className={`${field(errors.contactErr.email)} px-4`}>
                      <input
                        id="bus-email"
                        type="email"
                        autoComplete="email"
                        value={contact.email}
                        onChange={(e) => setContact({ ...contact, email: e.target.value })}
                        placeholder="rahul.sharma@example.com"
                        className="min-w-0 flex-1 bg-transparent text-sm text-[var(--theme-text-primary)] outline-none placeholder:text-[#999]"
                      />
                      <Image src={`${IMG}/mail.svg`} alt="" width={15} height={12} />
                    </div>
                    {errors.contactErr.email && <span className="text-[11px] text-[#dc2626]">{errors.contactErr.email}</span>}
                  </div>
                </div>
              </section>

            </fieldset>
            <section className={`${card} flex flex-col gap-4 drop-shadow-[1px_1px_5px_rgba(0,0,0,0.2)] sm:flex-row sm:items-center sm:justify-between`}>
              <div className="flex flex-col gap-1">
                <span className="text-sm leading-[14px] font-medium tracking-[0.55px] text-[#45464f] uppercase">{pricing ? "Final payable" : "Estimated Seat Fare"}</span>
                <p className="flex items-baseline gap-1">
                  <span className="text-[32px] leading-10 font-bold tracking-[-0.64px] text-[var(--theme-text-primary)] sm:text-4xl">
                    {formatAmount(pricing ? (pricing.fareBreakdown?.finalPayable ?? pricing.amount) : estimatedFare, pricing?.currency)}
                  </span>
                </p>
                <p className="text-xs leading-4 text-[#45464f]">
                  By proceeding, you agree to the{" "}
                  <Link href="/terms-conditions" className="text-[var(--theme-text-primary)] underline">
                    Terms of Service
                  </Link>{" "}
                  &amp;{" "}
                  <Link href="/terms-conditions" className="text-[var(--theme-text-primary)] underline">
                    Cancellation Policy
                  </Link>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={proceed}
                disabled={busy}
                className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--theme-primary)] px-6 py-4 text-lg xl:px-12 leading-7 font-bold tracking-[-0.5px] text-[var(--theme-white)] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)] hover:bg-[var(--theme-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (pricing ? "Updating fare..." : "Preparing booking...") : "Proceed to Payment"}
                <Image src={`${IMG}/proceed-arrow.svg`} alt="" width={13.33} height={13.33} />
              </button>
            </section>
          </div>

          <aside className="flex min-w-0 flex-col gap-6" aria-label="Fare details and offers">
            <PriceDetails estimatedTotal={estimatedFare} seatQuote={seatQuote} pricing={pricing} selectedCode={pricing ? null : selectedCouponCode} seatCount={seats.length} />
            {pricing ? (
              <OffersCard>
                <ConfirmedPromoControls
                  appliedCode={appliedCode}
                  offers={pricing.availableCoupons ?? []}
                  disabled={busy || couponLocked}
                  busy={busy}
                  locked={couponLocked}
                  code={couponInput}
                  onCodeChange={setCouponInput}
                  onApply={confirmCoupon}
                />
              </OffersCard>
            ) : (
              <PromoCard baseFare={estimatedFare} selectedCode={selectedCouponCode} onSelect={selectCoupon} />
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
