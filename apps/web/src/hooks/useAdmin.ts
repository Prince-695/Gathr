import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminService } from "@/services/adminService";
import { queryKeys } from "./queryKeys";

export function useAdminOverview() {
  return useQuery({
    queryKey: queryKeys.admin.overview,
    queryFn: () => adminService.getOverview(),
    staleTime: 15_000,
  });
}

export function useAdminBookings(
  params: { page?: number; limit?: number; status?: "CONFIRMED" | "CANCELLED" } = {},
) {
  return useQuery({
    queryKey: queryKeys.admin.bookings(params),
    queryFn: () => adminService.listAllBookings(params),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
}
