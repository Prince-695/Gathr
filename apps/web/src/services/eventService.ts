import type {
  AddSeatsInput,
  ApiSuccessResponse,
  CreateEventInput,
  EventDto,
  PaginationMeta,
  UpdateEventInput,
} from "@nocturne/shared";
import { apiClient } from "./apiClient";

export interface EventListParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  includePast?: boolean;
}

export interface EventSearchParams extends EventListParams {
  q?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
}

export const eventService = {
  async list(params: EventListParams = {}): Promise<{ events: EventDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<{ events: EventDto[] }, PaginationMeta>>(
      "/events",
      { params },
    );
    return {
      events: res.data.data.events,
      meta: res.data.meta!,
    };
  },

  async search(params: EventSearchParams): Promise<{ events: EventDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<{ events: EventDto[] }, PaginationMeta>>(
      "/events/search",
      { params },
    );
    return {
      events: res.data.data.events,
      meta: res.data.meta!,
    };
  },

  async getById(id: string): Promise<EventDto> {
    const res = await apiClient.get<ApiSuccessResponse<{ event: EventDto }>>(`/events/${id}`);
    return res.data.data.event;
  },

  async create(input: CreateEventInput): Promise<EventDto> {
    const res = await apiClient.post<ApiSuccessResponse<{ event: EventDto }>>("/events", input);
    return res.data.data.event;
  },

  async update(id: string, input: UpdateEventInput): Promise<EventDto> {
    const res = await apiClient.put<ApiSuccessResponse<{ event: EventDto }>>(
      `/events/${id}`,
      input,
    );
    return res.data.data.event;
  },

  async addSeats(id: string, input: AddSeatsInput): Promise<EventDto> {
    const res = await apiClient.post<ApiSuccessResponse<{ event: EventDto }>>(
      `/events/${id}/add-seats`,
      input,
    );
    return res.data.data.event;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/events/${id}`);
  },
};
