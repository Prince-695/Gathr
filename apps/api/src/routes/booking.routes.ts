import { Router } from "express";
import { listBookingsQuerySchema } from "@nocturne/shared";
import { BookingController } from "../controllers/booking.controller.js";
import { authenticate } from "../middleware/auth.js";
import { uuidParamSchema, validateRequest } from "../middleware/validateRequest.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const controller = new BookingController();

router.get(
  "/me",
  authenticate,
  validateRequest({ query: listBookingsQuerySchema }),
  asyncHandler(controller.myBookings),
);

router.post(
  "/:id/cancel",
  authenticate,
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.cancel),
);

export { router as bookingRouter };
