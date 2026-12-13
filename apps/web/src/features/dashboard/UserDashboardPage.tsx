import { ArrowRight, CalendarCheck, CheckCircle2, Compass, Ticket, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import {
  BookingCard,
  EmptyState,
  ErrorState,
  PageHeader,
  SectionHeader,
  StatCard,
} from "@/components/domain";
import { Button, Skeleton } from "@/components/ui";
import { useCancelBookingMutation, useMyBookings } from "@/hooks/useBookings";
import { formatEventDate } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

export function UserDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, isError, refetch } = useMyBookings({ page: 1, limit: 50 });
  const cancelMutation = useCancelBookingMutation();

  const bookings = data?.bookings ?? [];
  const now = Date.now();
  const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
  const cancelled = bookings.filter((b) => b.status === "CANCELLED");
  const upcoming = confirmed.filter((b) => new Date(b.event.dateTime).getTime() > now);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Member Overview"
        title={`Welcome back, ${user?.name ?? "Guest"}`}
        description="Track your upcoming passes, ticket confirmations, and recent activity."
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link to="/bookings">Manage Bookings</Link>
            </Button>
            <Button asChild>
              <Link to="/events">
                <Compass className="h-4 w-4" />
                Discover Events
              </Link>
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Upcoming Events"
              value={upcoming.length}
              hint="Active reservations ahead"
              icon={<CalendarCheck className="h-4 w-4" />}
              accent
            />
            <StatCard
              label="Total Bookings"
              value={bookings.length}
              hint="All-time reservations"
              icon={<Ticket className="h-4 w-4" />}
            />
            <StatCard
              label="Confirmed"
              value={confirmed.length}
              hint="Valid ticket passes"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
            <StatCard
              label="Cancelled"
              value={cancelled.length}
              hint="Seats released"
              icon={<XCircle className="h-4 w-4" />}
            />
          </div>

          <section className="mt-12">
            <SectionHeader
              eyebrow="Upcoming Schedule"
              title="Next reserved experiences"
              action={
                bookings.length > 0 ? (
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/bookings">
                      All Bookings
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                ) : undefined
              }
            />

            <div className="mt-6 space-y-4">
              {upcoming.length === 0 ? (
                <EmptyState
                  title="No upcoming reservations yet"
                  description="Explore upcoming concerts, conferences, sports, and theatre nights."
                  action={
                    <Button asChild>
                      <Link to="/events">Browse Upcoming Events</Link>
                    </Button>
                  }
                />
              ) : (
                upcoming.slice(0, 3).map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onCancelClick={(b) => cancelMutation.mutate(b.id)}
                    isCancelling={cancelMutation.isPending}
                  />
                ))
              )}
            </div>
          </section>

          {bookings.length > 0 && (
            <section className="mt-12 rounded-2xl border border-white/[0.09] bg-[#121722] p-6">
              <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">Recent Activity</h2>
              <ul className="mt-4 divide-y divide-white/[0.07]">
                {bookings.slice(0, 5).map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div className="text-[#A1A7B4]">
                      <span className="font-mono text-xs text-[#C6F36A]">{b.bookingReference}</span>{" "}
                      — {b.status === "CONFIRMED" ? "Booked" : "Cancelled"} {b.tickets} ticket(s) for{" "}
                      <Link to={`/events/${b.event.id}`} className="font-medium text-[#F5F3EE] hover:underline">
                        {b.event.name}
                      </Link>
                    </div>
                    <span className="text-xs text-[#697181]">{formatEventDate(b.bookedAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
