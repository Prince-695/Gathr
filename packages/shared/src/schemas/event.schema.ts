import { z } from "zod";
import { EVENT_CATEGORIES, EVENT_SORT_FIELDS, SORT_ORDERS } from "../constants/index.js";

const categoryInputSchema = z.preprocess(
  (val) => {
    if (typeof val !== "string") return val;
    const normalized = val.trim().toLowerCase();
    const match = EVENT_CATEGORIES.find((c) => c.toLowerCase() === normalized);
    return match ?? val;
  },
  z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({
      message: `Category must be one of: ${EVENT_CATEGORIES.join(", ")}`,
    }),
  }),
);

export const eventCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(3, "Event code must be at least 3 characters")
  .max(32, "Event code cannot exceed 32 characters")
  .regex(/^[A-Z0-9_-]+$/, "Event code may only contain uppercase letters, numbers, hyphens, and underscores");

export const createEventSchema = z.object({
  eventCode: eventCodeSchema,
  name: z.string().trim().min(3, "Event name must be at least 3 characters").max(140),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(4000),
  venue: z.string().trim().min(2, "Venue must be at least 2 characters").max(200),
  category: categoryInputSchema,
  dateTime: z.string().datetime({ offset: true, message: "Date and time must be a valid ISO-8601 timestamp" }),
  ticketPrice: z.coerce
    .number()
    .finite()
    .min(0, "Ticket price cannot be negative")
    .max(100000, "Ticket price exceeds maximum limit")
    .refine((val) => Math.round(val * 100) === val * 100, {
      message: "Ticket price can have at most 2 decimal places",
    }),
  totalSeats: z.coerce.number().int("Total seats must be a whole number").min(1).max(1000000),
  imageUrl: z.string().trim().url("Image URL must be a valid URL"),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number()
    .int("Seats to add must be a whole number")
    .min(1, "Must add at least 1 seat")
    .max(100000, "Cannot add more than 100,000 seats at once"),
});

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sortBy: z.enum(EVENT_SORT_FIELDS).default("dateTime"),
  sortOrder: z.enum(SORT_ORDERS).default("asc"),
  includePast: z.preprocess(
    (v) => (v === "true" || v === true ? true : v === "false" || v === false ? false : undefined),
    z.boolean().default(false),
  ),
});

export const searchEventsQuerySchema = listEventsQuerySchema
  .extend({
    q: z.string().trim().max(120).optional(),
    venue: z.string().trim().max(120).optional(),
    category: categoryInputSchema.optional(),
    dateFrom: z.string().datetime({ offset: true }).optional(),
    dateTo: z.string().datetime({ offset: true }).optional(),
    minPrice: z.coerce.number().finite().min(0).optional(),
    maxPrice: z.coerce.number().finite().min(0).optional(),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: "Minimum price cannot exceed maximum price",
      path: ["minPrice"],
    },
  )
  .refine(
    (data) =>
      !data.dateFrom ||
      !data.dateTo ||
      new Date(data.dateFrom).getTime() <= new Date(data.dateTo).getTime(),
    {
      message: "Start date must be before or equal to end date",
      path: ["dateFrom"],
    },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
