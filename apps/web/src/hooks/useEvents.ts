import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AddSeatsInput, CreateEventInput, UpdateEventInput } from "@nocturne/shared";
import { getErrorMessage } from "@/services/apiClient";
import {
  eventService,
  type EventListParams,
  type EventSearchParams,
} from "@/services/eventService";
import { queryKeys } from "./queryKeys";

export function useEventsList(params: EventListParams = {}) {
  return useQuery({
    queryKey: queryKeys.events.list(params),
    queryFn: () => eventService.list(params),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useSearchEvents(params: EventSearchParams) {
  return useQuery({
    queryKey: queryKeys.events.search(params),
    queryFn: () => eventService.search(params),
    staleTime: 20_000,
    placeholderData: keepPreviousData,
  });
}

export function useEventDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.events.detail(id),
    queryFn: () => eventService.getById(id),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useCreateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEventInput) => eventService.create(input),
    onSuccess: (event) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      toast.success(`Created event "${event.name}"`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEventInput }) =>
      eventService.update(id, input),
    onSuccess: (event) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(event.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      toast.success(`Updated "${event.name}"`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useAddSeatsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AddSeatsInput }) =>
      eventService.addSeats(id, input),
    onSuccess: (event) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(event.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      toast.success(`Updated capacity to ${event.totalSeats} seats (${event.availableSeats} available)`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => eventService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      toast.success("Event deleted");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
