import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import type { BookingDto } from "@nocturne/shared";
import { ErrorState, EventPoster } from "@/components/domain";
import { Badge, Button, Skeleton } from "@/components/ui";
import { useBookTicketsMutation } from "@/hooks/useBookings";
import { useEventDetail } from "@/hooks/useEvents";
import { formatCurrency, formatEventDate, formatEventTime } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

export function EventDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);

  const { data: event, isLoading, isError, error, refetch } = useEventDetail(id);
  const bookMutation = useBookTicketsMutation(id);

  const [tickets, setTickets] = useState(1);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDto | null>(null);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="mt-6 aspect-[21/9] w-full rounded-2xl" />
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <Skeleton className="h-64 lg:col-span-7" />
          <Skeleton className="h-72 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (isError || !event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <ErrorState
          title="Event unavailable"
          description={error instanceof Error ? error.message : "Could not locate this event."}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.availableSeats <= 0;
  const maxBookable = Math.min(20, event.availableSeats);
  const effectiveQty = Math.max(1, Math.min(tickets, Math.max(1, maxBookable)));
  const totalAmount = (Number.parseFloat(event.ticketPrice) * effectiveQty).toFixed(2);
  const isBookingDisabled = isPast || isSoldOut || bookMutation.isPending;

  const handleBook = () => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }

    bookMutation.mutate(
      { tickets: effectiveQty },
      {
        onSuccess: (booking) => {
          setConfirmedBooking(booking);
          setTickets(1);
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#A1A7B4] hover:text-[#C6F36A]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Events
      </Link>

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121722] p-3">
        <div className="relative">
          <EventPoster src={event.imageUrl} alt={event.name} aspect="hero" eager />
          <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2 rounded-full bg-[#08090D]/75 p-1.5 backdrop-blur-md">
            <Badge variant="lime">{event.category}</Badge>
            <Badge variant="neutral">{event.eventCode}</Badge>
            {isSoldOut && <Badge variant="danger">Sold Out</Badge>}
            {isPast && <Badge variant="warning">Event Started</Badge>}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Editorial Information */}
        <div className="space-y-8 lg:col-span-7">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F5F3EE] sm:text-4xl">
              {event.name}
            </h1>
            <div className="mt-4 flex flex-wrap gap-5 text-sm text-[#A1A7B4]">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#C6F36A]" aria-hidden="true" />
                {formatEventDate(event.dateTime)} · {formatEventTime(event.dateTime)}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#C6F36A]" aria-hidden="true" />
                {event.venue}
              </span>
            </div>
          </div>

          <section className="rounded-2xl border border-white/[0.09] bg-[#121722] p-6">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.15em] text-[#C6F36A]">
              About This Event
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#A1A7B4]">
              {event.description}
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.09] bg-[#0D1017] p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#697181]">Total Capacity</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#F5F3EE] tabular-nums">
                {event.totalSeats}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.09] bg-[#0D1017] p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#697181]">Seats Remaining</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#38C98B] tabular-nums">
                {event.availableSeats}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.09] bg-[#0D1017] p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#697181]">Ticket Price</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#F5F3EE] tabular-nums">
                {formatCurrency(event.ticketPrice)}
              </p>
            </div>
          </section>
        </div>

        {/* Transactional Booking Panel */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-white/[0.12] bg-[#121722] p-6 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
            <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#A1A7B4]">Standard Admission</p>
                <p className="mt-1 font-display text-3xl font-bold text-[#F5F3EE] tabular-nums">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
              <Badge variant={isSoldOut ? "danger" : isPast ? "warning" : "success"}>
                {isSoldOut ? "Sold Out" : isPast ? "Closed" : `${event.availableSeats} Available`}
              </Badge>
            </div>

            {confirmedBooking && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-[#38C98B]/35 bg-[#38C98B]/10 p-4"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#38C98B]" />
                  <div>
                    <p className="text-sm font-semibold text-[#F5F3EE]">
                      Reservation Confirmed — {confirmedBooking.bookingReference}
                    </p>
                    <p className="mt-1 text-xs text-[#A1A7B4]">
                      {confirmedBooking.tickets} ticket(s) locked for{" "}
                      {formatCurrency(confirmedBooking.totalPrice)}.
                    </p>
                    <Link
                      to="/bookings"
                      className="mt-2 inline-block text-xs font-semibold text-[#C6F36A] hover:underline"
                    >
                      View in My Bookings →
                    </Link>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#A1A7B4]">
                  Quantity
                </span>
                <div className="flex items-center gap-3 rounded-xl border border-white/[0.1] bg-[#0D1017] p-1">
                  <button
                    type="button"
                    aria-label="Decrease ticket quantity"
                    disabled={isBookingDisabled || effectiveQty <= 1}
                    onClick={() => setTickets((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#F5F3EE] hover:bg-white/[0.08] disabled:opacity-35"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span
                    data-testid="ticket-quantity"
                    className="w-8 text-center font-display text-base font-semibold text-[#F5F3EE] tabular-nums"
                  >
                    {effectiveQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase ticket quantity"
                    disabled={isBookingDisabled || effectiveQty >= maxBookable}
                    onClick={() => setTickets((q) => Math.min(maxBookable, q + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#F5F3EE] hover:bg-white/[0.08] disabled:opacity-35"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-6 space-y-2 rounded-xl border border-white/[0.08] bg-[#0D1017] p-4 text-sm">
                <div className="flex justify-between text-[#A1A7B4]">
                  <span>
                    {effectiveQty} × {formatCurrency(event.ticketPrice)}
                  </span>
                  <span className="tabular-nums">{formatCurrency(totalAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-white/[0.08] pt-2.5 font-display text-base font-bold text-[#F5F3EE]">
                  <span>Total</span>
                  <span data-testid="booking-total" className="text-[#C6F36A] tabular-nums">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>

              {user ? (
                <Button
                  size="lg"
                  className="mt-6 w-full"
                  disabled={isBookingDisabled}
                  isLoading={bookMutation.isPending}
                  onClick={handleBook}
                >
                  <Ticket className="h-4 w-4" />
                  {isSoldOut
                    ? "Sold Out"
                    : isPast
                      ? "Event Already Started"
                      : `Confirm ${effectiveQty} ${effectiveQty === 1 ? "Ticket" : "Tickets"}`}
                </Button>
              ) : (
                <Button
                  size="lg"
                  className="mt-6 w-full"
                  disabled={isPast || isSoldOut}
                  onClick={handleBook}
                >
                  {isSoldOut
                    ? "Sold Out"
                    : isPast
                      ? "Event Already Started"
                      : "Sign in to Book Tickets"}
                </Button>
              )}

              <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#697181]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#38C98B]" />
                Atomic reservation locks inventory in real time
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
