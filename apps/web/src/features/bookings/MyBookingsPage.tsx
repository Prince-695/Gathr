import { useState } from "react";
import { Link } from "react-router-dom";
import type { BookingDto } from "@nocturne/shared";
import {
  BookingCard,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/domain";
import { Button, Pagination, Skeleton, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import { useCancelBookingMutation, useMyBookings } from "@/hooks/useBookings";

export function MyBookingsPage() {
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CONFIRMED" | "CANCELLED">("ALL");
  const [page, setPage] = useState(1);
  const [bookingToCancel, setBookingToCancel] = useState<BookingDto | null>(null);

  const queryParams = {
    page,
    limit: 8,
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
  };

  const { data, isLoading, isError, refetch } = useMyBookings(queryParams);
  const cancelMutation = useCancelBookingMutation();

  const handleConfirmCancel = () => {
    if (!bookingToCancel) return;
    cancelMutation.mutate(bookingToCancel.id, {
      onSuccess: () => {
        setBookingToCancel(null);
      },
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Tickets & Passes"
        title="My Bookings"
        description="Inspect reservation references, ticket pricing snapshots, and cancel eligible upcoming bookings."
        actions={
          <Button asChild>
            <Link to="/events">Book More Events</Link>
          </Button>
        }
      />

      <Tabs
        value={statusFilter}
        onValueChange={(value) => {
          setStatusFilter(value as "ALL" | "CONFIRMED" | "CANCELLED");
          setPage(1);
        }}
      >
        <TabsList>
          <TabsTrigger value="ALL">All Bookings</TabsTrigger>
          <TabsTrigger value="CONFIRMED">Confirmed</TabsTrigger>
          <TabsTrigger value="CANCELLED">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-6 space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 w-full rounded-2xl" />
          ))
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : !data || data.bookings.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description={
              statusFilter === "ALL"
                ? "You haven't reserved any tickets yet. Discover upcoming events to get started."
                : `You have no ${statusFilter.toLowerCase()} bookings.`
            }
            action={
              <Button asChild>
                <Link to="/events">Discover Events</Link>
              </Button>
            }
          />
        ) : (
          <>
            {data.bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onCancelClick={(target) => setBookingToCancel(target)}
                isCancelling={cancelMutation.isPending && bookingToCancel?.id === booking.id}
              />
            ))}
            <div className="pt-4">
              <Pagination meta={data.meta} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(bookingToCancel)}
        onOpenChange={(open) => {
          if (!open) setBookingToCancel(null);
        }}
        title="Cancel this reservation?"
        description={
          bookingToCancel
            ? `Cancelling ${bookingToCancel.bookingReference} will release ${bookingToCancel.tickets} seat(s) back to "${bookingToCancel.event.name}" immediately.`
            : ""
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Tickets"
        isLoading={cancelMutation.isPending}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}
