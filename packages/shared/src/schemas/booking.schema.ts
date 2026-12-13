import { z } from "zod";

export const createBookingSchema = z.object({
  tickets: z
    .number({ invalid_type_error: "Ticket quantity must be a number" })
    .int("Ticket quantity must be a whole number")
    .min(1, "Must book at least 1 ticket")
    .max(20, "Cannot book more than 20 tickets in a single transaction"),
});

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(["CONFIRMED", "CANCELLED"]).optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
