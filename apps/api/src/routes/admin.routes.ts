import { Router } from "express";
import { listBookingsQuerySchema } from "@nocturne/shared";
import { AdminController } from "../controllers/admin.controller.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const controller = new AdminController();

router.use(authenticate, requireRole("ADMIN"));

router.get("/overview", asyncHandler(controller.overview));
router.get(
  "/bookings",
  validateRequest({ query: listBookingsQuerySchema }),
  asyncHandler(controller.bookings),
);

export { router as adminRouter };
