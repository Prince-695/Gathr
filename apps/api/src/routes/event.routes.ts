import { Router } from "express";
import {
  addSeatsSchema,
  createBookingSchema,
  createEventSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from "@nocturne/shared";
import { BookingController } from "../controllers/booking.controller.js";
import { EventController } from "../controllers/event.controller.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { uuidParamSchema, validateRequest } from "../middleware/validateRequest.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const eventController = new EventController();
const bookingController = new BookingController();

router.get(
  "/",
  validateRequest({ query: listEventsQuerySchema }),
  asyncHandler(eventController.list),
);

router.get(
  "/search",
  validateRequest({ query: searchEventsQuerySchema }),
  asyncHandler(eventController.search),
);

router.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(eventController.getById),
);

router.post(
  "/",
  authenticate,
  requireRole("ADMIN"),
  validateRequest({ body: createEventSchema }),
  asyncHandler(eventController.create),
);

router.put(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  validateRequest({ params: uuidParamSchema, body: updateEventSchema }),
  asyncHandler(eventController.update),
);

router.delete(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(eventController.remove),
);

router.post(
  "/:id/add-seats",
  authenticate,
  requireRole("ADMIN"),
  validateRequest({ params: uuidParamSchema, body: addSeatsSchema }),
  asyncHandler(eventController.addSeats),
);

router.post(
  "/:id/book",
  authenticate,
  validateRequest({ params: uuidParamSchema, body: createBookingSchema }),
  asyncHandler(bookingController.book),
);

export { router as eventRouter };
