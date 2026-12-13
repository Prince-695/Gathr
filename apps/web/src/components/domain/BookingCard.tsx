import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import type { BookingDto } from "@nocturne/shared";
import { Badge, Button } from "@/components/ui";
import { formatCurrency, formatEventDate, formatEventTime } from "@/lib/utils";
import { EventPoster } from "./EventPoster";

export function BookingCard({
  booking,
  onCancelClick,
  isCancelling = false,
}: {
  booking: BookingDto;
  onCancelClick?: (booking: BookingDto) => void;
  isCancelling?: boolean;
}) {
  const isConfirmed = booking.status === "CONFIRMED";

  return (
    <article className="flex flex-col justify-between gap-5 rounded-2xl border border-white/[0.09] bg-[#121722] p-5 transition-colors hover:border-white/[0.16] sm:flex-row sm:items-center">
      <div className="flex items-start gap-4">
        <Link to={`/events/${booking.event.id}`} className="shrink-0">
          <EventPoster
            src={booking.event.imageUrl}
            alt={booking.event.name}
            aspect="thumb"
            className="rounded-xl"
          />
        </Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isConfirmed ? "success" : "danger"}>{booking.status}</Badge>
            <span className="font-mono text-xs text-[#A1A7B4]">{booking.bookingReference}</span>
            <Badge variant="neutral">{booking.event.category}</Badge>
          </div>
          <Link
            to={`/events/${booking.event.id}`}
            className="mt-1.5 block font-display text-lg font-semibold text-[#F5F3EE] hover:text-[#C6F36A]"
          >
            {booking.event.name}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A1A7B4]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#C6F36A]" aria-hidden="true" />
              {formatEventDate(booking.event.dateTime)} · {formatEventTime(booking.event.dateTime)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {booking.event.venue}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Ticket className="h-3.5 w-3.5 text-[#79AFFF]" aria-hidden="true" />
              {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ×{" "}
              {formatCurrency(booking.ticketPriceAtBooking)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-row items-center justify-between gap-4 border-t border-white/[0.08] pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#697181]">Total Paid</p>
          <p className="font-display text-xl font-bold text-[#F5F3EE] tabular-nums">
            {formatCurrency(booking.totalPrice)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#697181]">
            Booked {formatEventDate(booking.bookedAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" asChild>
            <Link to={`/events/${booking.event.id}`}>Event Details</Link>
          </Button>
          {onCancelClick && booking.canCancel && (
            <Button
              variant="danger"
              size="sm"
              isLoading={isCancelling}
              onClick={() => onCancelClick(booking)}
            >
              Cancel Booking
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
