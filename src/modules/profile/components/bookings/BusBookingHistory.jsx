"use client";

import { useAuthGuard } from "@/modules/auth/hooks/useAuthGuard";
import {
  canReconcileBusBooking,
  cancelBusBooking,
  fetchBusBooking,
  fetchBusBookings,
  reconcileBusPayment,
} from "@/modules/bus/services/busBooking";
import {
  ArrowRightOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  IdcardOutlined,
  ShareAltOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Modal, Pagination, Skeleton } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { STATUS_TONE_CLASSES } from "../../utils/bookingStatus";
import ShareBookingModal from "./ShareBookingModal";

const PAGE_SIZE = 20;
const panel =
  "overflow-hidden rounded-2xl border border-[#E5EEF7] bg-white shadow-[0_10px_35px_rgba(5,20,75,0.08)]";
const card = `${panel} p-5`;
const header =
  "bg-linear-to-r from-[#05144b] to-[#0c2fb1] px-5 py-5 text-white";
const historyHref = "/profile?tab=BookingHistory&type=bus";
const formatDate = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : null;

function routeName(journey) {
  if (journey?.source && journey?.destination)
    return `${journey.source} → ${journey.destination}`;
  return journey?.operatorName || "Bus booking";
}

function bookingStatus(booking) {
  if (booking.cancellationStatus === "submitted")
    return "Cancellation submitted";
  if (booking.cancellationStatus === "processing")
    return "Cancellation processing";
  if (booking.cancellationStatus === "unknown")
    return "Cancellation status unknown";
  if (booking.paymentStatus === "refunded") return "Refunded";
  if (booking.paymentStatus === "refund_pending") return "Refund pending";
  if (booking.supplierStatus === "confirmed") return "Confirmed";
  if (booking.supplierStatus === "failed") return "Booking failed";
  if (booking.paymentStatus === "captured")
    return "Awaiting ticket confirmation";
  return "Awaiting payment";
}

function bookingAmount({ amount, currency }) {
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(currency)) return null;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    amount,
  );
}

function StatusBadge({ booking }) {
  const status = bookingStatus(booking);
  const tone =
    status === "Confirmed"
      ? "green"
      : booking.supplierStatus === "failed" ||
          booking.paymentStatus === "refunded"
        ? "red"
        : "orange";
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-semibold ${STATUS_TONE_CLASSES[tone]}`}
    >
      {status}
    </span>
  );
}

function CancelBookingButton({ booking, userId }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [remarks, setRemarks] = useState("");
  const detailKey = ["bus-booking", userId, booking.bookingId];
  const listKey = ["bus-bookings", userId];
  const cancellation = useMutation({
    mutationFn: () => cancelBusBooking(booking.bookingId, remarks.trim()),
    onSuccess: ({ cancellationStatus, cancellationId }) => {
      const update = (item) => ({
        ...item,
        cancellationStatus,
        cancellationId,
      });
      queryClient.setQueryData(
        detailKey,
        (current) => current && update(current),
      );
      queryClient.setQueriesData(
        { queryKey: listKey },
        (current) =>
          current && {
            ...current,
            bookings: current.bookings.map((item) =>
              item.bookingId === booking.bookingId ? update(item) : item,
            ),
          },
      );
      setOpen(false);
    },
    onError: (error) => {
      message.error(
        error.response?.data?.message ||
          error.message ||
          "Could not submit cancellation.",
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: detailKey }),
        queryClient.invalidateQueries({ queryKey: listKey }),
      ]),
  });

  if (
    booking.supplierStatus !== "confirmed" ||
    booking.paymentStatus !== "captured" ||
    booking.cancellationStatus
  )
    return null;

  return (
    <>
      <Button
        danger
        onClick={() => {
          setRemarks("");
          setOpen(true);
        }}
      >
        Cancel booking
      </Button>
      <Modal
        open={open}
        title="Cancel bus booking"
        okText="Submit cancellation"
        cancelText="Keep booking"
        okButtonProps={{ danger: true }}
        confirmLoading={cancellation.isPending}
        onOk={() => {
          if (!cancellation.isPending) cancellation.mutate();
        }}
        onCancel={() => {
          if (!cancellation.isPending) setOpen(false);
        }}
      >
        <p>
          This will request cancellation for the entire booking, including seats{" "}
          {booking.seatNames.join(", ")}.
        </p>
        <label
          htmlFor={`remarks-${booking.bookingId}`}
          className="mt-4 block font-medium"
        >
          Reason (optional)
        </label>
        <textarea
          id={`remarks-${booking.bookingId}`}
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
          maxLength={500}
          rows={3}
          disabled={cancellation.isPending}
          placeholder="Change of plans"
          className="mt-1 w-full rounded-lg border border-slate-300 p-2"
        />
      </Modal>
    </>
  );
}

function LoadError({ children, retry }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p>{children}</p>
      <Button onClick={() => retry()}>Retry</Button>
    </div>
  );
}

function BookingFields({ fields, className = "sm:grid-cols-2" }) {
  return (
    <dl className={`grid gap-3 ${className}`}>
      {fields
        .filter(([, value]) => value != null && value !== "")
        .map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[11px] tracking-wide text-gray-500 uppercase">
              {label}
            </dt>
            <dd className="mb-0 text-sm font-semibold break-words text-[#05144b]">
              {value}
            </dd>
          </div>
        ))}
    </dl>
  );
}

function formatJourneyTime(value) {
  if (!value) return null;
  const time = value.trim();
  if (/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)) {
    return dayjs(`2000-01-01T${time}`).format("h:mm A");
  }
  const dateTime = dayjs(time);
  return dateTime.isValid()
    ? dateTime.format("ddd, DD MMM YYYY [at] h:mm A")
    : time;
}

function journeyPointDetails(point, fallback) {
  const when = formatJourneyTime(point?.time);
  const address = [
    ...new Set(
      [point?.address, point?.landmark].filter(
        (part) => part && part !== point?.name,
      ),
    ),
  ].join(" · ");
  if (!point?.name && !when && !address) return fallback;

  return (
    <span className="block">
      {point?.name && <span className="block">{point.name}</span>}
      {when && (
        <span className="mt-0.5 block text-sm text-[#05144b]">{when}</span>
      )}
      {address && (
        <span className="mt-0.5 block text-sm font-normal text-gray-600">
          {address}
        </span>
      )}
    </span>
  );
}

function BusBookingDetails({ booking, userId, refreshStatus, refreshing }) {
  const { journey, passengers, contact } = booking;
  const [shareOpen, setShareOpen] = useState(false);
  const shareText = [
    routeName(journey),
    booking.bookingReferenceNo && `Booking Ref: ${booking.bookingReferenceNo}`,
    formatDate(booking.journeyDate) &&
      `Journey Date: ${formatDate(booking.journeyDate)}`,
    journey?.operatorName && `Operator: ${journey.operatorName}`,
    journey?.boardingPoint?.name &&
      `Boarding: ${[
        journey.boardingPoint.name,
        formatJourneyTime(journey.boardingPoint.time),
      ]
        .filter(Boolean)
        .join(" · ")}`,
    journey?.droppingPoint?.name &&
      `Dropping: ${[
        journey.droppingPoint.name,
        formatJourneyTime(journey.droppingPoint.time),
      ]
        .filter(Boolean)
        .join(" · ")}`,
    booking.seatNames.length && `Seats: ${booking.seatNames.join(", ")}`,
    `Status: ${bookingStatus(booking)}`,
    "Booked via Destinoway",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="space-y-4">
      <header className={`${panel} ${header}`}>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-white">
            {routeName(journey)}
          </h1>
          <StatusBadge booking={booking} />
        </div>
        <p className="mt-2 text-sm text-slate-200">
          {[formatDate(booking.journeyDate), journey?.operatorName]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(240px,0.7fr)]">
        <div className="min-w-0 space-y-4">
          <section className={panel} aria-labelledby="bus-ticket-journey">
            <h2
              id="bus-ticket-journey"
              className="border-b border-[#E5EEF7] bg-[#FAFCFF] px-5 py-4 text-base font-semibold text-[#05144b]"
            >
              <EnvironmentOutlined className="mr-2" /> Journey details
            </h2>
            <div className="p-5">
              <BookingFields
                fields={[
                  [
                    "Boarding point",
                    journeyPointDetails(
                      journey?.boardingPoint,
                      booking.boardingPointId,
                    ),
                  ],
                  [
                    "Dropping point",
                    journeyPointDetails(
                      journey?.droppingPoint,
                      booking.droppingPointId,
                    ),
                  ],
                  ["Departure time", formatJourneyTime(journey?.departureTime)],
                  ["Arrival time", formatJourneyTime(journey?.arrivalTime)],
                  ["Bus type", journey?.busType],
                  ["Seats", booking.seatNames.join(", ")],
                ]}
              />
            </div>
          </section>
          {passengers?.length > 0 && (
            <section className={card} aria-label="Passengers">
              <h2 className="mb-3 text-lg font-semibold text-[#05144b]">
                Passengers
              </h2>
              <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 px-3">
                {passengers.map((passenger, index) => (
                  <li key={passenger.seatName ?? index} className="py-2">
                    <p className="font-semibold text-[#05144b]">
                      <IdcardOutlined className="mr-2" />
                      {passenger.title} {passenger.firstName}{" "}
                      {passenger.lastName}
                    </p>
                    <p className="text-sm text-gray-600">
                      {[
                        passenger.seatName && `Seat ${passenger.seatName}`,
                        passenger.age != null && `Age ${passenger.age}`,
                        passenger.ticketNumber &&
                          `Ticket ${passenger.ticketNumber}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className={panel} aria-labelledby="bus-ticket-summary">
          <h2
            id="bus-ticket-summary"
            className="border-b border-[#E5EEF7] bg-[#FAFCFF] px-5 py-4 text-base font-semibold text-[#05144b]"
          >
            <WalletOutlined className="mr-2" /> Booking summary
          </h2>
          <div className="space-y-4 p-5">
            <BookingFields
              fields={[
                ["Booking ID", booking.bookingId],
                ["Booking reference", booking.bookingReferenceNo],
                ["PNR", booking.supplierPnr],
                ["Ticket number", booking.ticketNumber],
                ["Cancellation reference", booking.cancellationId],
                [
                  "Refund status",
                  booking.paymentStatus === "refunded"
                    ? "Refunded"
                    : booking.paymentStatus === "refund_pending"
                      ? "Refund pending"
                      : null,
                ],
                ["Refund reference", booking.refundId],
                ["Contact email", contact?.email],
                ["Contact phone", contact?.phone],
              ]}
              className="sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2"
            />
            {bookingAmount(booking) && (
              <div className="rounded-xl bg-linear-to-r from-[#05144b] to-[#0c2fb1] p-4 text-white">
                <p className="text-xs tracking-wide text-white/80 uppercase">
                  Total amount
                </p>
                <p className="text-2xl font-bold">{bookingAmount(booking)}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {refreshStatus && (
                <Button loading={refreshing} onClick={refreshStatus}>
                  Refresh ticket status
                </Button>
              )}
              <Button
                icon={<ShareAltOutlined />}
                onClick={() => setShareOpen(true)}
              >
                Share booking
              </Button>
              <CancelBookingButton booking={booking} userId={userId} />
            </div>
          </div>
        </aside>
      </div>
      <ShareBookingModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        shareText={shareText}
        shareNote="The shared summary includes journey details and seats. Your contact and passenger details stay private."
      />
    </div>
  );
}

export default function BusBookingHistory() {
  const { session, isAuthenticated } = useAuthGuard();
  const [page, setPage] = useState(1);
  const userId = session?.user?.id;
  const list = useQuery({
    queryKey: ["bus-bookings", userId, page],
    queryFn: ({ signal }) =>
      fetchBusBookings({ page, limit: PAGE_SIZE, signal }),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === userId ? previous : undefined,
    enabled: isAuthenticated,
    retry: 1,
  });

  if (!isAuthenticated)
    return <div className={card}>Sign in to view your bus bookings.</div>;

  return (
    <section
      aria-labelledby="bus-booking-history"
      className="flex flex-col gap-4"
    >
      <header className={`${panel} ${header}`}>
        <h2
          id="bus-booking-history"
          className="text-xl font-semibold text-white"
        >
          Bus bookings
        </h2>
        {list.data && (
          <p className="mt-1 text-sm text-white/80">
            {list.data.pagination.total}{" "}
            {list.data.pagination.total === 1 ? "booking" : "bookings"}
          </p>
        )}
      </header>
      {(list.isPending || list.isPlaceholderData) && (
        <div className={card}>
          <Skeleton active />
        </div>
      )}
      {list.isError && (
        <div className={card}>
          <LoadError retry={list.refetch}>
            Unable to load bus bookings.
          </LoadError>
          {page > 1 && (
            <Button className="mt-3" onClick={() => setPage(page - 1)}>
              Previous page
            </Button>
          )}
        </div>
      )}
      {!list.isPlaceholderData && list.data?.bookings.length === 0 && (
        <p className={card}>No bus bookings found.</p>
      )}
      {!list.isPlaceholderData &&
        list.data?.bookings.map((booking) => (
          <article
            key={booking.bookingId}
            className={`${card} transition-shadow hover:shadow-[0_16px_40px_rgba(5,20,75,0.14)]`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-start gap-4">
                <span
                  className="grid size-12 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#05144b] to-[#0c2fb1] text-xl text-[#fda20f]"
                  aria-hidden="true"
                >
                  <EnvironmentOutlined />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-[#05144b]">
                      {routeName(booking.journey)}
                    </h3>
                    <StatusBadge booking={booking} />
                  </div>
                  {booking.journey?.source &&
                    booking.journey?.destination &&
                    booking.journey?.operatorName && (
                      <p className="mt-1 text-sm text-gray-600">
                        {booking.journey.operatorName}
                      </p>
                    )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`${historyHref}&bookingId=${encodeURIComponent(booking.bookingId)}`}
                  className="buttion-background-color inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white!"
                >
                  View ticket details <ArrowRightOutlined />
                </Link>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-[#E5EEF7] bg-[#FAFCFF] p-4">
              <BookingFields
                fields={[
                  [
                    "Journey date",
                    formatDate(booking.journeyDate) && (
                      <>
                        <CalendarOutlined className="mr-1" />
                        {formatDate(booking.journeyDate)}
                      </>
                    ),
                  ],
                  ["Seats", booking.seatNames.join(", ")],
                  ["Total amount", bookingAmount(booking)],
                  ["Booking ID", booking.bookingId],
                ]}
                className="grid-cols-2 xl:grid-cols-4"
              />
            </div>
          </article>
        ))}
      {list.data?.pagination.total > PAGE_SIZE && (
        <Pagination
          className="self-end"
          current={page}
          pageSize={PAGE_SIZE}
          total={list.data.pagination.total}
          showSizeChanger={false}
          onChange={setPage}
        />
      )}
    </section>
  );
}

export function BusTicketPage({ bookingId }) {
  const { session, isAuthenticated } = useAuthGuard();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const userId = session?.user?.id;
  const detailKey = ["bus-booking", userId, bookingId];
  const details = useQuery({
    queryKey: detailKey,
    queryFn: ({ signal }) => fetchBusBooking(bookingId, { signal }),
    enabled: isAuthenticated,
    retry: 1,
  });
  const refresh = useMutation({
    mutationFn: async (booking) => {
      if (canReconcileBusBooking(booking)) {
        await reconcileBusPayment(booking.bookingId);
      }
    },
    onError: (error) => {
      message.error(
        error.response?.data?.message || "Could not refresh the ticket status.",
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: detailKey }),
        queryClient.invalidateQueries({ queryKey: ["bus-bookings", userId] }),
      ]),
  });
  const booking = details.data;
  const canRefresh =
    booking &&
    (canReconcileBusBooking(booking) ||
      (booking.paymentStatus === "captured" &&
        booking.supplierStatus !== "confirmed") ||
      booking.paymentStatus === "refund_pending" ||
      Boolean(booking.cancellationStatus));

  return (
    <div className="space-y-4">
      <Link
        href={historyHref}
        className="inline-flex rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#05144b] shadow-sm"
      >
        ← Back to bus bookings
      </Link>
      {!isAuthenticated && (
        <div className={card}>Sign in to view this ticket.</div>
      )}
      {isAuthenticated && details.isPending && (
        <div className={card}>
          <Skeleton active />
        </div>
      )}
      {isAuthenticated && details.isError && (
        <div className={card}>
          <LoadError retry={details.refetch}>
            Unable to load this bus booking.
          </LoadError>
        </div>
      )}
      {isAuthenticated && booking && (
        <BusBookingDetails
          booking={booking}
          userId={userId}
          refreshStatus={
            canRefresh
              ? () => {
                  if (!refresh.isPending) refresh.mutate(booking);
                }
              : undefined
          }
          refreshing={refresh.isPending}
        />
      )}
    </div>
  );
}
