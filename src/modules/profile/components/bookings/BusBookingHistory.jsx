"use client";

import { useAuthGuard } from "@/modules/auth/hooks/useAuthGuard";
import { fetchBusBooking, fetchBusBookings } from "@/modules/bus/services/busBooking";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Button, Modal, Pagination, Skeleton } from "antd";
import dayjs from "dayjs";
import { useState } from "react";

const PAGE_SIZE = 20;
const card = "rounded-2xl border border-[#E5EEF7] bg-white p-5";
const formatDate = (value) => value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : null;

function routeName(journey) {
  if (journey?.source && journey?.destination) return `${journey.source} → ${journey.destination}`;
  return journey?.operatorName || "Bus booking";
}

function bookingStatus(booking) {
  if (booking.cancellationStatus === "submitted") return "Cancellation submitted";
  if (booking.cancellationStatus === "processing") return "Cancellation processing";
  if (booking.cancellationStatus === "unknown") return "Cancellation status unknown";
  if (booking.paymentStatus === "refunded") return "Refunded";
  if (booking.paymentStatus === "refund_pending") return "Refund pending";
  if (booking.supplierStatus === "confirmed") return "Confirmed";
  if (booking.supplierStatus === "failed") return "Booking failed";
  if (booking.paymentStatus === "captured") return "Awaiting ticket confirmation";
  return "Awaiting payment";
}

function bookingAmount({ amount, currency }) {
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(currency)) return null;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount);
}

function LoadError({ children, retry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3">
      <p>{children}</p>
      <Button onClick={() => retry()}>Retry</Button>
    </div>
  );
}

function BookingFields({ fields }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {fields.filter(([, value]) => value != null && value !== "").map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-gray-600">{label}</dt>
          <dd className="break-words font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BusBookingDetails({ booking }) {
  const { journey, passengers, contact } = booking;
  const pointDetails = (point) => [point?.name, point?.time, point?.address, point?.landmark].filter(Boolean).join(" · ");

  return (
    <div className="space-y-5">
      <BookingFields fields={[
        ["Route", routeName(journey)],
        ["Operator", journey?.operatorName],
        ["Bus type", journey?.busType],
        ["Journey date", formatDate(booking.journeyDate)],
        ["Departure time", journey?.departureTime],
        ["Arrival time", journey?.arrivalTime],
        ["Boarding point", pointDetails(journey?.boardingPoint) || booking.boardingPointId],
        ["Dropping point", pointDetails(journey?.droppingPoint) || booking.droppingPointId],
        ["Booking ID", booking.bookingId],
        ["Booking reference", booking.bookingReferenceNo],
        ["Status", bookingStatus(booking)],
        ["Total amount", bookingAmount(booking)],
        ["Seats", booking.seatNames.join(", ")],
        ["PNR", booking.supplierPnr],
        ["Ticket number", booking.ticketNumber],
        ["Cancellation reference", booking.cancellationId],
        ["Refund reference", booking.refundId],
        ["Contact email", contact?.email],
        ["Contact phone", contact?.phone],
      ]} />
      {passengers?.length > 0 && (
        <section aria-label="Passengers">
          <h3 className="mb-2 font-semibold">Passengers</h3>
          <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 px-3">
            {passengers.map((passenger, index) => (
              <li key={passenger.seatName ?? index} className="py-2">
                <p className="font-medium">{passenger.title} {passenger.firstName} {passenger.lastName}</p>
                <p className="text-sm text-gray-600">
                  {[
                    passenger.seatName && `Seat ${passenger.seatName}`,
                    passenger.age != null && `Age ${passenger.age}`,
                    passenger.ticketNumber && `Ticket ${passenger.ticketNumber}`,
                  ].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function BusBookingHistory() {
  const { session, isAuthenticated } = useAuthGuard();
  const [page, setPage] = useState(1);
  const [bookingId, setBookingId] = useState(null);
  const userId = session?.user?.id;
  const list = useQuery({
    queryKey: ["bus-bookings", userId, page],
    queryFn: ({ signal }) => fetchBusBookings({ page, limit: PAGE_SIZE, signal }),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === userId ? keepPreviousData(previous) : undefined,
    enabled: isAuthenticated,
    retry: 1,
  });
  const details = useQuery({
    queryKey: ["bus-booking", userId, bookingId],
    queryFn: ({ signal }) => fetchBusBooking(bookingId, { signal }),
    enabled: isAuthenticated && Boolean(bookingId),
    retry: 1,
  });

  if (!isAuthenticated) return <div className={card}>Sign in to view your bus bookings.</div>;

  return (
    <section aria-labelledby="bus-booking-history" className="flex flex-col gap-4">
      <h2 id="bus-booking-history" className="text-xl font-semibold text-[#05144b]">Bus bookings</h2>
      {(list.isPending || list.isPlaceholderData) && <div className={card}><Skeleton active /></div>}
      {list.isError && (
        <div className={card}>
          <LoadError retry={list.refetch}>Unable to load bus bookings.</LoadError>
          {page > 1 && <Button className="mt-3" onClick={() => setPage(page - 1)}>Previous page</Button>}
        </div>
      )}
      {!list.isPlaceholderData && list.data?.bookings.length === 0 && <p className={card}>No bus bookings found.</p>}
      {!list.isPlaceholderData && list.data?.bookings.map((booking) => (
        <article key={booking.bookingId} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[#05144b]">{routeName(booking.journey)}</h3>
              <p className="text-sm text-gray-600">{bookingStatus(booking)}</p>
            </div>
            <Button onClick={() => setBookingId(booking.bookingId)}>View booking</Button>
          </div>
          <div className="mt-4">
            <BookingFields fields={[
              ["Journey date", formatDate(booking.journeyDate)],
              ["Seats", booking.seatNames.join(", ")],
              ["Total amount", bookingAmount(booking)],
              ["Booking ID", booking.bookingId],
            ]} />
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
      <Modal title="Bus booking details" open={Boolean(bookingId)} onCancel={() => setBookingId(null)} footer={null}>
        {details.isPending && <Skeleton active />}
        {details.isError && <LoadError retry={details.refetch}>Unable to load this bus booking.</LoadError>}
        {details.data && <BusBookingDetails booking={details.data} />}
      </Modal>
    </section>
  );
}
