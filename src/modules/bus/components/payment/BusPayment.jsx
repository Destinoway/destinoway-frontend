"use client";

import { useAuthGuard } from "@/modules/auth/hooks/useAuthGuard";
import { canReconcileBusBooking, createBusPaymentOrder, fetchBusPaymentStatus, reconcileBusPayment, verifyBusPayment } from "@/modules/bus/services/busBooking";
import { loadRazorpay } from "@/modules/payments/utils/loadRazorpay";
import { busBookingHrefFromParams, busSearchHref } from "@/modules/bus/utils/busSearchHref";
import { CheckCircleFilled, ClockCircleOutlined, InfoCircleFilled } from "@ant-design/icons";
import { App } from "antd";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import BookingSkeleton from "../booking/BookingSkeleton";
import { PromoCard } from "../booking/FareSidebar";
import {
  TripSummary,
  readBookingSession,
  useHydrated,
  writeBookingSession,
} from "../booking/bookingShared";
const IMG = "/images/bus/payment";

function formatAmount(amount, currency) {
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(currency)) return "Fare shown in checkout";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount);
}

function bookingStatusText(itinerary) {
  if (itinerary.state === "confirmed") return "Ticket confirmed";
  if (itinerary.paymentStatus === "refunded") return "Payment refunded";
  if (itinerary.paymentStatus === "refund_pending") return "Booking failed. Refund in progress.";
  if (itinerary.supplierStatus === "failed") return "The supplier could not confirm this booking.";
  if (itinerary.supplierStatus === "unknown") return "The supplier booking status is still unknown.";
  if (itinerary.paymentStatus === "captured") return "Payment received. Awaiting ticket confirmation.";
  return "Awaiting payment verification and ticket confirmation.";
}

function openCheckout(checkout) {
  return new Promise((resolve, reject) => {
    const razorpay = new window.Razorpay({
      key: checkout.keyId,
      order_id: checkout.orderId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: "Destinoway",
      handler: (response) => resolve({
        orderId: response.razorpay_order_id,
        paymentId: response.razorpay_payment_id,
        signature: response.razorpay_signature,
      }),
      modal: { ondismiss: () => resolve(null) },
    });
    try {
      razorpay.open();
    } catch (error) {
      reject(error);
    }
  });
}

export default function BusPayment({ params }) {
  const { message } = App.useApp();
  const { session, isAuthenticated, requireAuth } = useAuthGuard();
  const hydrated = useHydrated();
  const [saved, setSaved] = useState(() =>
    typeof window === "undefined" ? null : readBookingSession(params),
  );
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const [result, setResult] = useState(null);
  const ownerId = isAuthenticated ? session.user.id : null;
  const showResult = result && saved?.checkoutOwner === ownerId;

  useEffect(() => {
    if (!showResult) return;
    const redirect = setTimeout(() => router.replace("/"), 10000);
    return () => clearTimeout(redirect);
  }, [router, showResult]);

  const bookingHref = busBookingHrefFromParams(params);

  if (!hydrated) return <BookingSkeleton />;

  const selection = saved?.selection;
  if (!selection || (!saved.itinerary?.bookingId && !Object.values(saved.itineraries ?? {}).some((seat) => seat.bookingId))) {
    return (
      <div className="mx-auto max-w-lg p-8 text-[var(--theme-text-primary)]">
        <h1 className="text-xl font-bold">Booking details needed</h1>
        <Link className="underline" href={selection ? bookingHref : busSearchHref(params)}>
          {selection ? "Back to Traveler Details" : "Back to Bus Results"}
        </Link>
      </div>
    );
  }

  const { bus, seats, pickup, drop } = selection;
  if (showResult) {
    const confirmed = result.state === "confirmed";
    return (
      <main className="min-h-[65vh] bg-[var(--theme-website-background)] px-4 py-8 sm:py-12">
        <section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-[#E5EEF7] bg-[var(--theme-white)] shadow-[0_10px_35px_rgba(5,20,75,0.08)]">
          <header role="status" className={`bg-linear-to-r px-5 py-9 text-center text-[var(--theme-white)] sm:py-12 ${confirmed ? "from-[#0f766e] via-[#168679] to-[#217f76]" : "from-[var(--theme-gradient-start)] to-[var(--theme-hover)]"}`}>
            {confirmed ? <CheckCircleFilled className="text-5xl" /> : <InfoCircleFilled className="text-5xl" />}
            <h1 className="mx-auto mt-4 max-w-xl text-2xl font-bold text-[var(--theme-white)] sm:text-4xl">{bookingStatusText(result)}</h1>
          </header>
          <div className="p-5 sm:p-6">
            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-[#E5EEF7] bg-[#FAFCFF] p-4 text-[var(--theme-text-primary)] sm:grid-cols-3">
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-xs text-gray-500">Route</dt>
                <dd className="mt-1 font-semibold">{params.from?.split(",")[0]} &rarr; {params.to?.split(",")[0]}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">{seats.length === 1 ? "Seat" : "Seats"}</dt>
                <dd className="mt-1 font-semibold">{seats.map((seat) => seat.id).join(", ")}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">{result.supplierPnr ? "PNR" : "Booking reference"}</dt>
                <dd className="mt-1 break-all font-semibold">{result.supplierPnr || result.bookingReferenceNo || result.bookingId}</dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link href="/profile?tab=BookingHistory&type=bus" className="buttion-background-color rounded-lg px-5 py-2.5 text-sm font-semibold text-[var(--theme-white)]!">
                View booking history
              </Link>
              <Link href="/" className="rounded-lg border border-[#E5EEF7] px-5 py-2.5 text-sm font-semibold text-[var(--theme-text-primary)] hover:bg-[#FAFCFF]">
                Go home
              </Link>
            </div>
            <p className="mt-4 text-center text-sm text-gray-600"><ClockCircleOutlined className="mr-1" />Returning to the homepage in 10 seconds.</p>
          </div>
        </section>
      </main>
    );
  }

  const hasBookingItinerary = Boolean(saved.itinerary?.bookingId);
  const payments = hasBookingItinerary
    ? [{ label: `${seats.length === 1 ? "Seat" : "Seats"} ${seats.map((seat) => seat.id).join(", ")}`, itinerary: saved.itinerary }]
    : seats.map((seat) => ({ seatKey: seat.key, label: `Seat ${seat.id}`, itinerary: saved.itineraries[seat.key] }));
  const currencies = new Set(payments.map(({ itinerary }) => itinerary?.currency));
  const hasTotal = currencies.size === 1 && payments.every(({ itinerary }) => Number.isFinite(itinerary?.amount));
  const total = hasTotal
    ? formatAmount(payments.reduce((sum, { itinerary }) => sum + itinerary.amount, 0), payments[0].itinerary.currency)
    : "Unavailable";
  const singlePayment = payments.length === 1 ? payments[0] : null;
  const canPay = singlePayment?.itinerary?.state === "ready";
  const isOwner = isAuthenticated && saved.checkoutOwner === session.user.id;
  const lead = saved.passengers?.[0];
  const contact = saved.contact;

  const saveProgress = (seatKey, patch) => {
    const current = readBookingSession(params);
    if (!current || current.checkoutOwner !== session.user.id) {
      throw new Error("Could not restore your payment progress.");
    }
    const next = writeBookingSession(params, hasBookingItinerary ? {
      itinerary: { ...current.itinerary, ...patch },
    } : {
      itineraries: {
        ...current.itineraries,
        [seatKey]: { ...current.itineraries[seatKey], ...patch },
      },
    });
    if (!next) throw new Error("Could not save your payment progress.");
    setSaved(next);
  };

  const saveStatus = (seatKey, { supplierStatus, paymentStatus }) =>
    saveProgress(seatKey, {
      supplierStatus,
      paymentStatus,
      state: supplierStatus === "confirmed" ? "confirmed" : "checking",
    });

  const runPayment = async (seatKey, itinerary, pay) => {
    if (!isOwner || active.current || (pay && !canPay)) return;
    active.current = true;
    setBusy(true);

    try {
      const { bookingId } = itinerary;
      const status = await fetchBusPaymentStatus(bookingId);
      if (!pay && canReconcileBusBooking(status)) {
        saveStatus(seatKey, status);
        saveStatus(seatKey, await reconcileBusPayment(bookingId));
        return;
      }
      if (
        !pay ||
        status.supplierStatus !== "not_started" ||
        ["captured", "refund_pending", "refunded"].includes(status.paymentStatus)
      ) {
        saveStatus(seatKey, status);
        return;
      }
      if (!(await loadRazorpay())) throw new Error("Unable to load Razorpay.");
      const checkout = itinerary.checkout ?? await createBusPaymentOrder(bookingId);
      saveProgress(seatKey, { checkout, state: "checking" });
      const payment = await openCheckout(checkout);
      if (!payment) {
        saveProgress(seatKey, { state: "ready" });
        return;
      }
      const verified = await verifyBusPayment(bookingId, payment);
      saveStatus(seatKey, verified);
      setResult({ ...verified, state: verified.supplierStatus === "confirmed" ? "confirmed" : "checking" });
    } catch (error) {
      message.error(error.response?.data?.message || error.message || "Could not complete the payment request.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#d5e0e6] px-4 pb-16">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[146px] bg-[#05144b]" />
      <div className="relative mx-auto max-w-[1251px]">
        <Link href={bookingHref} className="inline-block py-7 text-sm font-semibold text-[var(--theme-white)] hover:underline">
          <span aria-hidden>&larr;</span> Back to Traveler Details
        </Link>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_401px]">
          <div className="flex min-w-0 flex-col gap-6">
            <TripSummary bus={bus} seats={seats} pickup={pickup} drop={drop} date={params} />
            {isOwner && lead && (
              <section aria-label="Traveler details" className="flex min-h-[72px] flex-wrap items-center justify-between gap-4 rounded-xl bg-[var(--theme-white)] p-4 text-[var(--theme-text-primary)] shadow-sm">
                <div className="flex items-center gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#dce9ff]">
                    <Image src={`${IMG}/passenger.svg`} alt="" width={18.33} height={18.33} />
                  </span>
                  <div>
                    <p className="flex flex-wrap items-center gap-1 font-bold leading-[22px]">
                      {lead.title} {lead.first} {lead.last}
                      {seats.length > 1 && (
                        <span className="rounded bg-[#e5eeff] px-1 text-[11px]">+{seats.length - 1} {seats.length === 2 ? "Traveler" : "Travelers"}</span>
                      )}
                    </p>
                    <p className="text-xs text-[#727272]">
                      Primary passenger &middot; Seats <span className="font-semibold text-[var(--theme-text-secondary)]">{seats.map((seat) => seat.id).join(", ")}</span>
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#45464f]">
                  {contact?.phone && <span className="flex items-center gap-1"><Image src={`${IMG}/phone.svg`} alt="" width={10} height={14.67} /> +91 {contact.phone}</span>}
                  {contact?.email && <span className="flex min-w-0 items-center gap-1"><Image src={`${IMG}/mail.svg`} alt="" width={13.33} height={10.67} /> <span className="break-all">{contact.email}</span></span>}
                </div>
              </section>
            )}
            <section aria-labelledby="bus-make-payment" className="overflow-hidden rounded-xl bg-[var(--theme-white)] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)]">
              <h1 id="bus-make-payment" className="flex items-center gap-3.5 bg-[#eff4ff] p-4 text-lg leading-6 font-semibold text-[var(--theme-text-primary)]">
                <Image src={`${IMG}/wallet-header.svg`} alt="" width={19} height={18} />
                {canPay ? "Make Payment" : "Payment status"}
              </h1>
              <div className="p-4 sm:p-6">
              {!isOwner ? (
                <div className="mt-4">
                  <p>Sign in with the account that started this booking to view payment details.</p>
                  {!isAuthenticated && (
                    <button type="button" className="mt-2 font-bold underline" onClick={() => requireAuth()}>Log In</button>
                  )}
                </div>
              ) : (
                <>
                  {payments.length > 1 && payments.some(({ itinerary }) => itinerary?.state !== "confirmed") && (
                    <p role="status" className="mt-3 rounded-lg bg-[#eff4ff] p-3 text-sm text-[#45464f]">
                      Single checkout for multiple seats is currently unavailable.
                    </p>
                  )}
                  {canPay && (
                    <div className="rounded-xl bg-[var(--theme-website-background)] p-4">
                      <p className="font-semibold text-[var(--theme-text-primary)]">Pay securely with Razorpay</p>
                      <p className="mt-1 text-sm text-[#45464f]">Choose your payment method in Razorpay Checkout.</p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-[#45464f]">Total Payable Amount</p>
                          <p className="text-xl font-bold text-[var(--theme-text-primary)]">{total}</p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runPayment(singlePayment.seatKey, singlePayment.itinerary, true)}
                          className="flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-primary)] px-8 py-4 text-sm font-bold text-[var(--theme-white)] shadow-sm disabled:opacity-50"
                        >
                          <Image src={`${IMG}/lock.svg`} alt="" width={13.33} height={17.5} />
                          {busy ? "Processing..." : "Make Payment"}
                        </button>
                      </div>
                    </div>
                  )}
                  {!canPay && <ul className="divide-y divide-[#e2e8f0] rounded-xl bg-slate-50 px-4">
                    {payments.map(({ seatKey, label, itinerary }) => (
                      <li key={seatKey ?? label} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <p className="font-semibold text-[var(--theme-text-primary)]">{label}</p>
                          {["confirmed", "checking"].includes(itinerary?.state) && <p role="status">{bookingStatusText(itinerary)}</p>}
                          {!itinerary?.bookingId && (
                            <p className="text-red-700">
                              {itinerary?.state === "failed"
                                ? "Itinerary creation failed."
                                : "Itinerary status is unavailable. Contact support before booking this seat again."}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-3">
                        {itinerary?.bookingId && itinerary.state !== "confirmed" && itinerary.paymentStatus !== "refunded" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => runPayment(seatKey, itinerary, false)}
                            className="font-semibold text-[var(--theme-text-primary)] underline disabled:opacity-50"
                          >
                            Check status
                          </button>
                        )}
                        </div>
                      </li>
                    ))}
                  </ul>}
                </>
              )}
              </div>
            </section>
          </div>
          {isOwner && (
            <aside className="flex min-w-0 flex-col gap-6" aria-label="Fare details and offers">
              <section className="rounded-xl bg-[var(--theme-white)] p-5 drop-shadow-[1px_1px_5px_rgba(0,0,0,0.2)] sm:p-6" aria-labelledby="bus-price-details">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                  <h2 id="bus-price-details" className="text-xl leading-6 font-semibold text-[var(--theme-text-primary)]">Price Details</h2>
                  <span className="rounded-full bg-[#e5eeff] px-2 py-0.5 text-[11px] leading-[14px] font-medium tracking-[0.33px] text-[#45464f]">
                    {seats.length} {seats.length === 1 ? "Passenger" : "Passengers"}
                  </span>
                </div>
                <dl className="flex flex-col gap-2 pt-2 text-sm leading-5 text-[#45464f]">
                  {payments.map(({ seatKey, label, itinerary }) => (
                    <div key={seatKey ?? label} className="flex justify-between gap-3">
                      <dt>{label}</dt>
                      <dd className="font-medium text-[var(--theme-text-primary)]">{itinerary?.bookingId ? formatAmount(itinerary.amount, itinerary.currency) : "Unavailable"}</dd>
                    </div>
                  ))}
                  <div className="mt-4 flex items-baseline justify-between gap-3 rounded-xl bg-[#eff4ff] p-4 font-bold text-[var(--theme-text-primary)]">
                    <dt className="text-base">Total Amount</dt>
                    <dd className="text-xl leading-8">{total}</dd>
                  </div>
                </dl>
              </section>
              {canPay && <PromoCard baseFare={seats.reduce((sum, seat) => sum + seat.price, 0)} />}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
