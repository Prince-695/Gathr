import type {
  AdminOverviewDto,
  ApiSuccessResponse,
  BookingDto,
  PaginationMeta,
} from "@nocturne/shared";
import { apiClient } from "./apiClient";

export const adminService = {
  async getOverview(): Promise<AdminOverviewDto> {
    const res = await apiClient.get<ApiSuccessResponse<{ overview: AdminOverviewDto }>>(
      "/admin/overview",
    );
    return res.data.data.overview;
  },

  async listAllBookings(params: {
    page?: number;
    limit?: number;
    status?: "CONFIRMED" | "CANCELLED";
  } = {}): Promise<{ bookings: BookingDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<
      ApiSuccessResponse<{ bookings: BookingDto[] }, PaginationMeta>
    >("/admin/bookings", { params });
    return {
      bookings: res.data.data.bookings,
      meta: res.data.meta!,
    };
  },
};
