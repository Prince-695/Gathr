import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { CreateBookingInput } from "@nocturne/shared";
import { getErrorMessage } from "@/services/apiClient";
import { bookingService } from "@/services/bookingService";
import { queryKeys } from "./queryKeys";

export function useMyBookings(
  params: { page?: number; limit?: number; status?: "CONFIRMED" | "CANCELLED" } = {},
) {
  return useQuery({
    queryKey: queryKeys.bookings.me(params),
    queryFn: () => bookingService.myBookings(params),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
}

export function useBookTicketsMutation(eventId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateBookingInput) => bookingService.book(eventId, input),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      toast.success(`Booking ${booking.bookingReference} confirmed!`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
    },
  });
}

export function useCancelBookingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => bookingService.cancel(bookingId),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(booking.eventId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      toast.success(`Cancelled ${booking.bookingReference} and restored ${booking.tickets} seat(s).`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
